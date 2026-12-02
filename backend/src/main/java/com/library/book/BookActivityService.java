package com.library.book;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import com.library.common.LibraryTime;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The admin book drawer: inventory history, who has the book now, who is waiting. Plain SQL across the loan and
 * reservation tables, so the book package does not depend on their services.
 */
@Service
@Transactional(readOnly = true)
public class BookActivityService {

	public record InventoryEntry(int fromTotal, int toTotal, String reason, String changedBy, Instant at) {
	}

	public record Borrower(Long loanId, String userName, String userEmail, Instant borrowedAt, LocalDate dueDate, boolean overdue) {
	}

	/** position is set for WAITING entries only (1 = next); READY ones are already held at the desk. */
	public record QueueEntry(Long reservationId, String userName, String status, Integer position, Instant queuedAt,
			Instant holdExpiresAt) {
	}

	public record BookActivity(List<InventoryEntry> inventory, List<Borrower> borrowers, List<QueueEntry> queue) {
	}

	private final JdbcTemplate jdbc;
	private final BookRepository books;
	private final LibraryTime time;

	public BookActivityService(JdbcTemplate jdbc, BookRepository books, LibraryTime time) {
		this.jdbc = jdbc;
		this.books = books;
		this.time = time;
	}

	public BookActivity activity(Long bookId) {
		if (!books.existsById(bookId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		LocalDate today = time.today();
		List<InventoryEntry> inventory = jdbc.query("""
				select e.from_total, e.to_total, e.reason, u.full_name, e.created_at
				from book_inventory_events e left join users u on u.id = e.changed_by
				where e.book_id = ? order by e.created_at desc, e.id desc limit 50""",
				(rs, row) -> new InventoryEntry(rs.getInt("from_total"), rs.getInt("to_total"), rs.getString("reason"),
						rs.getString("full_name"), utc(rs, "created_at")),
				bookId);
		List<Borrower> borrowers = jdbc.query("""
				select l.id, u.full_name, u.email, l.borrowed_at, l.due_date from loans l join users u on u.id = l.user_id
				where l.book_id = ? and l.status = 'ACTIVE' order by l.due_date, l.id""",
				(rs, row) -> {
					LocalDate due = rs.getDate("due_date").toLocalDate();
					return new Borrower(rs.getLong("id"), rs.getString("full_name"), rs.getString("email"), utc(rs, "borrowed_at"), due,
							today.isAfter(due));
				},
				bookId);
		// READY first (already held), then the WAITING queue in order
		List<QueueEntry> queue = jdbc.query("""
				select r.id, u.full_name, r.status, r.queued_at, r.hold_expires_at from reservations r join users u on u.id = r.user_id
				where r.book_id = ? and r.status in ('READY', 'WAITING')
				order by r.status = 'WAITING', r.queue_rank""",
				(rs, row) -> new QueueEntry(rs.getLong("id"), rs.getString("full_name"), rs.getString("status"), null,
						utc(rs, "queued_at"), utc(rs, "hold_expires_at")),
				bookId);
		int ready = (int) queue.stream().filter(q -> q.status().equals("READY")).count();
		List<QueueEntry> numbered = queue.stream()
			.map(q -> q.status().equals("WAITING")
					? new QueueEntry(q.reservationId(), q.userName(), q.status(), queue.indexOf(q) - ready + 1, q.queuedAt(), q.holdExpiresAt())
					: q)
			.toList();
		return new BookActivity(inventory, borrowers, numbered);
	}

	// DATETIME columns hold UTC; reading them as LocalDateTime avoids any JVM time-zone conversion
	private static Instant utc(ResultSet rs, String column) throws SQLException {
		LocalDateTime value = rs.getObject(column, LocalDateTime.class);
		return value == null ? null : value.toInstant(ZoneOffset.UTC);
	}

}
