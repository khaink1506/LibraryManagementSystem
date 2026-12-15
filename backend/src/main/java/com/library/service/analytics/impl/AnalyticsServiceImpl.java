package com.library.service.analytics.impl;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.library.dto.response.analytics.CountByLabel;
import com.library.dto.response.analytics.DailyLoans;
import com.library.dto.response.fine.FineStats;
import com.library.dto.response.analytics.Kpi;
import com.library.dto.response.loan.OverdueLoan;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.analytics.RecentPayment;
import com.library.dto.response.analytics.Summary;
import com.library.dto.response.analytics.TopBook;
import com.library.entity.LibraryPolicy;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.service.analytics.AnalyticsService;
import com.library.service.policy.PolicyService;
import com.library.util.FineCalculator;
import com.library.util.LibraryTime;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read-only aggregates for the admin dashboard, in plain SQL: GROUP BY queries are clearer here than JPA.
 */
@Service
@Transactional(readOnly = true)
public class AnalyticsServiceImpl implements AnalyticsService {

	private static final int MAX_TREND_DAYS = 366;

	private final JdbcTemplate jdbc;
	private final LibraryTime time;
	private final PolicyService policyService;

	public AnalyticsServiceImpl(JdbcTemplate jdbc, LibraryTime time, PolicyService policyService) {
		this.jdbc = jdbc;
		this.time = time;
		this.policyService = policyService;
	}

	@Override
	public Summary summary() {
		LocalDate today = time.today();
		return jdbc.queryForObject("""
				select
				  (select count(*) from books where active) as titles,
				  (select coalesce(sum(total_copies), 0) from books where active) as copies,
				  (select count(*) from loans where status = 'ACTIVE') as active_loans,
				  (select count(*) from loans where status = 'ACTIVE' and due_date < ?) as overdue_loans,
				  (select count(*) from users where role = 'MEMBER' and enabled) as members,
				  (select count(*) from reservations where status in ('WAITING', 'READY')) as open_reservations,
				  (select coalesce(sum(amount_minor - paid_minor), 0) from fines where status = 'UNPAID') as unpaid_fines""",
				(rs, row) -> new Summary(rs.getLong("titles"), rs.getLong("copies"), rs.getLong("active_loans"),
						rs.getLong("overdue_loans"), rs.getLong("members"), rs.getLong("open_reservations"),
						rs.getLong("unpaid_fines")),
				Date.valueOf(today));
	}

	/** One entry per day in [from, to], days without loans included as 0 so the chart has no gaps. */
	@Override
	public List<DailyLoans> loansTrend(LocalDate from, LocalDate to) {
		// null bounds default to the last 30 days, today included
		to = to != null ? to : time.today();
		from = from != null ? from : to.minusDays(29);
		validateRange(from, to);
		String offset = time.utcOffset();
		Map<LocalDate, long[]> counts = new HashMap<>();
		jdbc.query("""
				select d, sum(borrowed) as borrowed, sum(returned) as returned from (
				  select date(convert_tz(borrowed_at, '+00:00', ?)) as d, 1 as borrowed, 0 as returned from loans
				  union all
				  select date(convert_tz(returned_at, '+00:00', ?)), 0, 1 from loans where returned_at is not null
				) t where d between ? and ? group by d""",
				rs -> {
					counts.put(rs.getDate("d").toLocalDate(), new long[] { rs.getLong("borrowed"), rs.getLong("returned") });
				},
				offset, offset, Date.valueOf(from), Date.valueOf(to));
		return from.datesUntil(to.plusDays(1)).map(day -> {
			long[] c = counts.getOrDefault(day, new long[2]);
			return new DailyLoans(day, c[0], c[1]);
		}).toList();
	}

	/**
	 * Books, active loans and overdue loans as they stood at the end of each library day, plus revenue per day; for the
	 * range and the range of equal length just before it (trend pill). Past states are rebuilt from the loans' borrow,
	 * due and return dates, so no daily snapshot is stored. A recursive CTE lists the days (at most 2 × 366 &lt; 1000,
	 * MySQL's default recursion limit).
	 */
	@Override
	public List<Kpi> kpis(LocalDate from, LocalDate to) {
		// null bounds default to the last 30 days, today included
		to = to != null ? to : time.today();
		from = from != null ? from : to.minusDays(29);
		validateRange(from, to);
		long length = ChronoUnit.DAYS.between(from, to) + 1;
		LocalDate previousFrom = from.minusDays(length);
		String offset = time.utcOffset();

		Map<LocalDate, long[]> stock = new HashMap<>();
		jdbc.query("""
				with recursive days (d) as (
				  select cast(? as date) union all select d + interval 1 day from days where d < ?
				)
				select d,
				  (select count(*) from books b where b.active and b.created_at < e) as books,
				  (select count(*) from loans l where l.borrowed_at < e and (l.returned_at is null or l.returned_at >= e)) as active_loans,
				  (select count(*) from loans l where l.due_date < d and l.borrowed_at < e
				     and (l.returned_at is null or l.returned_at >= e)) as overdue
				from (select d, convert_tz(timestamp(d + interval 1 day), ?, '+00:00') as e from days) t""",
				rs -> {
					stock.put(rs.getDate("d").toLocalDate(),
							new long[] { rs.getLong("books"), rs.getLong("active_loans"), rs.getLong("overdue") });
				},
				Date.valueOf(previousFrom), Date.valueOf(to), offset);

		Map<LocalDate, Long> revenue = new HashMap<>();
		jdbc.query("""
				select d, sum(amount) as amount from (
				  select date(convert_tz(created_at, '+00:00', ?)) as d, amount_minor as amount from fine_payments where status = 'SUCCEEDED'
				  union all
				  select date(convert_tz(created_at, '+00:00', ?)), amount_minor from subscription_payments where status = 'SUCCEEDED'
				) t where d between ? and ? group by d""",
				rs -> {
					revenue.put(rs.getDate("d").toLocalDate(), rs.getLong("amount"));
				},
				offset, offset, Date.valueOf(previousFrom), Date.valueOf(to));

		List<LocalDate> current = from.datesUntil(to.plusDays(1)).toList();
		List<LocalDate> previous = previousFrom.datesUntil(from).toList();
		List<Kpi> kpis = new ArrayList<>();
		String[] stockKeys = { "books", "activeLoans", "overdue" };
		for (int i = 0; i < stockKeys.length; i++) {
			int column = i;
			List<Long> series = current.stream().map(day -> stock.getOrDefault(day, new long[3])[column]).toList();
			long before = stock.getOrDefault(previous.get(previous.size() - 1), new long[3])[column];
			kpis.add(new Kpi(stockKeys[i], series.get(series.size() - 1), before, series));
		}
		List<Long> revenueSeries = current.stream().map(day -> revenue.getOrDefault(day, 0L)).toList();
		long revenueBefore = previous.stream().mapToLong(day -> revenue.getOrDefault(day, 0L)).sum();
		kpis.add(new Kpi("revenue", revenueSeries.stream().mapToLong(Long::longValue).sum(), revenueBefore, revenueSeries));
		return kpis;
	}

	/** Subscriptions started in the range per plan (every new account starts one on the default plan). */
	@Override
	public List<CountByLabel> newSubscriptions(LocalDate from, LocalDate to) {
		// null bounds default to the last 30 days, today included
		to = to != null ? to : time.today();
		from = from != null ? from : to.minusDays(29);
		validateRange(from, to);
		String offset = time.utcOffset();
		return jdbc.query("""
				select p.id, p.name, count(*) as n from subscriptions s join subscription_plans p on p.id = s.plan_id
				where s.starts_at >= convert_tz(timestamp(?), ?, '+00:00') and s.starts_at < convert_tz(timestamp(?), ?, '+00:00')
				group by p.id, p.name order by n desc, p.name""",
				(rs, row) -> new CountByLabel(rs.getLong("id"), rs.getString("name"), rs.getLong("n")),
				Date.valueOf(from), offset, Date.valueOf(to.plusDays(1)), offset);
	}

	/** Books borrowed most often in the range, with what the dashboard card shows. */
	@Override
	public List<TopBook> topBooks(LocalDate from, LocalDate to, int limit) {
		// null bounds default to the last 30 days, today included
		to = to != null ? to : time.today();
		from = from != null ? from : to.minusDays(29);
		validateRange(from, to);
		String offset = time.utcOffset();
		return jdbc.query("""
				select b.id, b.title, b.author, b.cover_url, count(*) as n from loans l join books b on b.id = l.book_id
				where l.borrowed_at >= convert_tz(timestamp(?), ?, '+00:00') and l.borrowed_at < convert_tz(timestamp(?), ?, '+00:00')
				group by b.id, b.title, b.author, b.cover_url order by n desc, b.title limit ?""",
				(rs, row) -> new TopBook(rs.getLong("id"), rs.getString("title"), rs.getString("author"), rs.getString("cover_url"),
						rs.getLong("n")),
				Date.valueOf(from), offset, Date.valueOf(to.plusDays(1)), offset, Math.max(1, Math.min(limit, 20)));
	}

	/** ACTIVE loans past their due date, longest overdue first, with the fine returning them today would cost. */
	@Override
	public PageResponse<OverdueLoan> overdueLoans(int page, int size) {
		LocalDate today = time.today();
		int pageSize = Math.max(1, Math.min(size, 50));
		int pageNumber = Math.max(0, page);
		long total = jdbc.queryForObject("select count(*) from loans where status = 'ACTIVE' and due_date < ?", Long.class,
				Date.valueOf(today));
		LibraryPolicy policy = policyService.current();
		List<OverdueLoan> rows = jdbc.query("""
				select l.id, l.user_id, u.full_name, u.email, l.book_id, b.title, l.due_date, l.last_reminded_at
				from loans l join users u on u.id = l.user_id join books b on b.id = l.book_id
				where l.status = 'ACTIVE' and l.due_date < ? order by l.due_date, l.id limit ? offset ?""",
				(rs, row) -> {
					LocalDate due = rs.getDate("due_date").toLocalDate();
					long days = ChronoUnit.DAYS.between(due, today);
					return new OverdueLoan(rs.getLong("id"), rs.getLong("user_id"), rs.getString("full_name"), rs.getString("email"),
							rs.getLong("book_id"), rs.getString("title"), due, days,
							FineCalculator.amount(days, policy.getFineGraceDays(), policy.getFinePerDayMinor(), policy.getFineCapMinor()),
							utcInstant(rs, "last_reminded_at"));
				},
				Date.valueOf(today), pageSize, (long) pageNumber * pageSize);
		return new PageResponse<>(rows, pageNumber, pageSize, total, (int) ((total + pageSize - 1) / pageSize));
	}

	/** Latest fine and plan payments of every reader, newest first. */
	@Override
	public List<RecentPayment> recentPayments(int limit) {
		return jdbc.query("""
				select code, kind, full_name, description, amount_minor, status, created_at from (
				  select p.code, 'FINE' as kind, u.full_name, 'Tiền phạt' as description, p.amount_minor, p.status, p.created_at
				  from fine_payments p join users u on u.id = p.user_id
				  union all
				  select p.code, 'PLAN', u.full_name, concat('Gói ', sp.name, if(p.billing = 'YEAR', ' · 1 năm', '')),
				    p.amount_minor, p.status, p.created_at
				  from subscription_payments p join users u on u.id = p.user_id join subscription_plans sp on sp.id = p.plan_id
				) t order by created_at desc limit ?""",
				(rs, row) -> new RecentPayment(rs.getString("code"), rs.getString("kind"), rs.getString("full_name"),
						rs.getString("description"), rs.getLong("amount_minor"), rs.getString("status"), utcInstant(rs, "created_at")),
				Math.max(1, Math.min(limit, 50)));
	}

	private static void validateRange(LocalDate from, LocalDate to) {
		if (from.isAfter(to) || from.plusDays(MAX_TREND_DAYS).isBefore(to)) {
			throw new BusinessException(ErrorCode.INVALID_QUERY);
		}
	}

	// DATETIME columns hold UTC; reading them as LocalDateTime avoids any JVM time-zone conversion
	private static Instant utcInstant(ResultSet rs, String column) throws SQLException {
		LocalDateTime value = rs.getObject(column, LocalDateTime.class);
		return value == null ? null : value.toInstant(ZoneOffset.UTC);
	}

	// a book in several genres counts once for each of them
	@Override
	public List<CountByLabel> loansByGenre() {
		return jdbc.query("""
				select g.id, g.name, count(*) as n from loans l
				join book_genres bg on bg.book_id = l.book_id join genres g on g.id = bg.genre_id
				group by g.id, g.name order by n desc, g.name limit 15""",
				(rs, row) -> new CountByLabel(rs.getLong("id"), rs.getString("name"), rs.getLong("n")));
	}

	@Override
	public FineStats fines() {
		return jdbc.queryForObject("""
				select
				  coalesce(sum(case when status = 'UNPAID' then amount_minor - paid_minor end), 0) as unpaid_amount,
				  count(case when status = 'UNPAID' then 1 end) as unpaid_count,
				  coalesce(sum(case when status = 'WAIVED' then amount_minor - paid_minor end), 0) as waived_amount,
				  count(case when status = 'WAIVED' then 1 end) as waived_count
				from fines""",
				(rs, row) -> new FineStats(rs.getLong("unpaid_amount"), rs.getLong("unpaid_count"),
						rs.getLong("waived_amount"), rs.getLong("waived_count")));
	}

}
