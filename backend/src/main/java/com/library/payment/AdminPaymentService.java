package com.library.payment;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.library.common.LibraryTime;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.payment.PaymentHistoryController.Kind;
import com.library.payment.dto.PaymentDetail;
import com.library.payment.dto.PaymentRow;
import com.library.user.UserMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Every fine and plan payment for the admin, read straight from both payment tables with one UNION query (the same
 * approach as the dashboard's recent payments). Read only: payments are never changed after they are saved.
 */
@Service
public class AdminPaymentService {

	public enum Status {
		SUCCEEDED, FAILED
	}

	public enum Source {
		ONLINE, DESK
	}

	/** @param from first day, to last day (library calendar days, both inclusive); any field may be null */
	public record Filter(Kind kind, Status status, Source source, LocalDate from, LocalDate to, String q) {
	}

	static final int EXPORT_LIMIT = 10_000;

	// both tables in one shape; desk = recorded by staff (only fines can be)
	private static final String BASE = """
			from (
			  select p.id, p.code, 'FINE' as kind, p.user_id, p.amount_minor, p.method, p.card_last4, p.status, p.created_at,
			    p.recorded_by is not null as desk,
			    (select count(*) from fine_payment_items i where i.payment_id = p.id) as item_count, null as plan_name, null as billing
			  from fine_payments p
			  union all
			  select p.id, p.code, 'PLAN', p.user_id, p.amount_minor, p.method, p.card_last4, p.status, p.created_at,
			    false, 0, sp.name, p.billing
			  from subscription_payments p join subscription_plans sp on sp.id = p.plan_id
			) t join users u on u.id = t.user_id""";

	private static final String COLUMNS = "select t.*, u.full_name, u.email, u.avatar_file ";

	private final JdbcTemplate jdbc;
	private final LibraryTime time;

	public AdminPaymentService(JdbcTemplate jdbc, LibraryTime time) {
		this.jdbc = jdbc;
		this.time = time;
	}

	@Transactional(readOnly = true)
	public PageResponse<PaymentRow> list(Filter filter, int page, int size) {
		List<Object> args = new ArrayList<>();
		String where = where(filter, args);
		long total = jdbc.queryForObject("select count(*) " + BASE + where, Long.class, args.toArray());
		args.add(size);
		args.add((long) page * size);
		List<PaymentRow> rows = jdbc.query(COLUMNS + BASE + where + " order by t.created_at desc, t.code desc limit ? offset ?",
				(rs, row) -> toRow(rs), args.toArray());
		return new PageResponse<>(rows, page, size, total, (int) ((total + size - 1) / size));
	}

	/** The same filters as the list, newest first, at most {@value #EXPORT_LIMIT} rows. */
	@Transactional(readOnly = true)
	public List<PaymentRow> export(Filter filter) {
		List<Object> args = new ArrayList<>();
		String where = where(filter, args);
		args.add(EXPORT_LIMIT);
		return jdbc.query(COLUMNS + BASE + where + " order by t.created_at desc, t.code desc limit ?", (rs, row) -> toRow(rs),
				args.toArray());
	}

	@Transactional(readOnly = true)
	public PaymentDetail detail(String code) {
		List<PaymentRow> found = jdbc.query(COLUMNS + BASE + " where t.code = ?", (rs, row) -> toRow(rs), code);
		if (found.isEmpty()) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		PaymentRow payment = found.get(0);
		Instant at = payment.createdAt();
		String recordedBy = null;
		String note = null;
		List<PaymentDetail.Item> items;
		if (payment.kind() == Kind.FINE) {
			List<String[]> desk = jdbc.query("""
					select u.full_name, p.note from fine_payments p left join users u on u.id = p.recorded_by where p.code = ?""",
					(rs, row) -> new String[] { rs.getString("full_name"), rs.getString("note") }, code);
			recordedBy = desk.get(0)[0];
			note = desk.get(0)[1];
			items = jdbc.query("""
					select b.title, f.overdue_days, i.amount_minor
					from fine_payments p join fine_payment_items i on i.payment_id = p.id join fines f on f.id = i.fine_id
					join loans l on l.id = f.loan_id join books b on b.id = l.book_id
					where p.code = ? order by f.created_at, f.id""",
					(rs, row) -> new PaymentDetail.Item(rs.getString("title"), "Trễ " + rs.getInt("overdue_days") + " ngày",
							rs.getLong("amount_minor")),
					code);
		}
		else {
			items = jdbc.query("""
					select sp.name, p.billing, p.periods, p.amount_minor
					from subscription_payments p join subscription_plans sp on sp.id = p.plan_id where p.code = ?""",
					(rs, row) -> new PaymentDetail.Item(rs.getString("name"),
							"YEAR".equals(rs.getString("billing")) ? "1 năm (" + rs.getInt("periods") + " kỳ)" : rs.getInt("periods") + " kỳ",
							rs.getLong("amount_minor")),
					code);
		}
		boolean succeeded = "SUCCEEDED".equals(payment.status());
		List<PaymentDetail.Event> timeline = new ArrayList<>();
		timeline.add(new PaymentDetail.Event("CREATED", at, null));
		if (payment.desk()) {
			timeline.add(new PaymentDetail.Event("RECORDED", at, recordedBy));
		}
		else {
			timeline.add(new PaymentDetail.Event(succeeded ? "APPROVED" : "DECLINED", at, null));
		}
		if (succeeded) {
			timeline.add(new PaymentDetail.Event("APPLIED", at, null));
		}
		// a declined payment paid nothing: its fines/plan stay as they were
		return new PaymentDetail(payment, recordedBy, note, succeeded ? items : List.of(), timeline);
	}

	// conditions as SQL with ? placeholders; user input only ever goes into args
	private String where(Filter filter, List<Object> args) {
		List<String> conditions = new ArrayList<>();
		if (filter.kind() != null) {
			conditions.add("t.kind = ?");
			args.add(filter.kind().name());
		}
		if (filter.status() != null) {
			conditions.add("t.status = ?");
			args.add(filter.status().name());
		}
		if (filter.source() != null) {
			conditions.add("t.desk = ?");
			args.add(filter.source() == Source.DESK);
		}
		if (filter.from() != null) {
			conditions.add("t.created_at >= ?");
			args.add(utc(time.startOf(filter.from())));
		}
		if (filter.to() != null) {
			conditions.add("t.created_at < ?");
			args.add(utc(time.startOf(filter.to().plusDays(1))));
		}
		if (filter.q() != null && !filter.q().isBlank()) {
			String pattern = "%" + filter.q().strip().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
			conditions.add("(lower(u.full_name) like ? or lower(u.email) like ? or lower(t.code) like ?)");
			args.add(pattern);
			args.add(pattern);
			args.add(pattern);
		}
		return conditions.isEmpty() ? "" : " where " + String.join(" and ", conditions);
	}

	private static PaymentRow toRow(ResultSet rs) throws SQLException {
		Kind kind = Kind.valueOf(rs.getString("kind"));
		String description;
		if (kind == Kind.FINE) {
			int count = rs.getInt("item_count");
			description = count > 1 ? "Tiền phạt · " + count + " khoản" : "Tiền phạt";
		}
		else {
			description = "Gói " + rs.getString("plan_name") + ("YEAR".equals(rs.getString("billing")) ? " · 1 năm" : "");
		}
		return new PaymentRow(rs.getString("code"), kind, rs.getLong("user_id"), rs.getString("full_name"), rs.getString("email"),
				UserMapper.avatarUrl(rs.getString("avatar_file")), description, rs.getLong("amount_minor"),
				PaymentMethod.valueOf(rs.getString("method")), rs.getString("card_last4"), rs.getString("status"),
				rs.getBoolean("desk"), rs.getObject("created_at", LocalDateTime.class).toInstant(ZoneOffset.UTC));
	}

	// DATETIME columns hold UTC: compare with UTC LocalDateTime values so the JVM time zone never shifts them
	private static LocalDateTime utc(Instant instant) {
		return LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
	}

}
