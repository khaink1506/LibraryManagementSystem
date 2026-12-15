package com.library.service.book.impl;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import com.library.dto.response.book.BookActivity;
import com.library.dto.response.book.BookActivity.Borrower;
import com.library.dto.response.book.BookActivity.InventoryEntry;
import com.library.dto.response.book.BookActivity.QueueEntry;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.service.book.BookActivityService;
import com.library.util.LibraryTime;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The admin book drawer: inventory history, who has the book now, who is waiting. Plain SQL across the loan and
 * reservation tables, so the book package does not depend on their services.
 */
@Service
@Transactional(readOnly = true)
public class BookActivityServiceImpl implements BookActivityService {

	private final JdbcTemplate jdbc;
	private final BookRepository books;
	private final LibraryTime time;

	public BookActivityServiceImpl(JdbcTemplate jdbc, BookRepository books, LibraryTime time) {
		this.jdbc = jdbc;
		this.books = books;
		this.time = time;
	}

	@Override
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
		int ready = (int) queue.stream().filter(q -> q.getStatus().equals("READY")).count();
		List<QueueEntry> numbered = queue.stream()
			.map(q -> q.getStatus().equals("WAITING")
					? new QueueEntry(q.getReservationId(), q.getUserName(), q.getStatus(), queue.indexOf(q) - ready + 1, q.getQueuedAt(), q.getHoldExpiresAt())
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
