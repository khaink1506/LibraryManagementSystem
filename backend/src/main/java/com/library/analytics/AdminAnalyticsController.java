package com.library.analytics;

import java.time.LocalDate;
import java.util.List;

import com.library.analytics.dto.CountByLabel;
import com.library.analytics.dto.DailyLoans;
import com.library.analytics.dto.FineStats;
import com.library.analytics.dto.Kpi;
import com.library.analytics.dto.OverdueLoan;
import com.library.analytics.dto.RecentPayment;
import com.library.analytics.dto.TopBook;
import com.library.analytics.dto.Summary;
import com.library.common.LibraryTime;
import com.library.common.PageResponse;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {

	private final AnalyticsService analytics;
	private final LibraryTime time;

	public AdminAnalyticsController(AnalyticsService analytics, LibraryTime time) {
		this.analytics = analytics;
		this.time = time;
	}

	@GetMapping("/summary")
	Summary summary() {
		return analytics.summary();
	}

	/** Defaults to the last 30 days, today included. */
	@GetMapping("/loans-trend")
	List<DailyLoans> loansTrend(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		LocalDate end = to != null ? to : time.today();
		return analytics.loansTrend(from != null ? from : end.minusDays(29), end);
	}

	/** Same default range as loans-trend. */
	@GetMapping("/top-books")
	List<TopBook> topBooks(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
			@RequestParam(defaultValue = "5") int limit) {
		LocalDate end = to != null ? to : time.today();
		return analytics.topBooks(from != null ? from : end.minusDays(29), end, limit);
	}

	@GetMapping("/kpis")
	List<Kpi> kpis(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		LocalDate end = to != null ? to : time.today();
		return analytics.kpis(from != null ? from : end.minusDays(29), end);
	}

	@GetMapping("/new-subscriptions")
	List<CountByLabel> newSubscriptions(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		LocalDate end = to != null ? to : time.today();
		return analytics.newSubscriptions(from != null ? from : end.minusDays(29), end);
	}

	@GetMapping("/overdue-loans")
	PageResponse<OverdueLoan> overdueLoans(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "5") int size) {
		return analytics.overdueLoans(page, size);
	}

	@GetMapping("/recent-payments")
	List<RecentPayment> recentPayments(@RequestParam(defaultValue = "8") int limit) {
		return analytics.recentPayments(limit);
	}

	@GetMapping("/genres")
	List<CountByLabel> genres() {
		return analytics.loansByGenre();
	}

	@GetMapping("/fines")
	FineStats fines() {
		return analytics.fines();
	}

}
