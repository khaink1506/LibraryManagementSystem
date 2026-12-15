package com.library.controller.analytics;

import java.time.LocalDate;
import java.util.List;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.analytics.CountByLabel;
import com.library.dto.response.analytics.DailyLoans;
import com.library.dto.response.fine.FineStats;
import com.library.dto.response.analytics.Kpi;
import com.library.dto.response.loan.OverdueLoan;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.analytics.RecentPayment;
import com.library.dto.response.analytics.Summary;
import com.library.dto.response.analytics.TopBook;
import com.library.service.analytics.AnalyticsService;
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

	public AdminAnalyticsController(AnalyticsService analytics) {
		this.analytics = analytics;
	}

	@GetMapping("/summary")
	ApiResponse<Summary> summary() {
		return ApiResponse.ok(analytics.summary());
	}

	/** Defaults to the last 30 days, today included. */
	@GetMapping("/loans-trend")
	ApiResponse<List<DailyLoans>> loansTrend(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		return ApiResponse.ok(analytics.loansTrend(from, to));
	}

	/** Same default range as loans-trend. */
	@GetMapping("/top-books")
	ApiResponse<List<TopBook>> topBooks(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
			@RequestParam(defaultValue = "5") int limit) {
		return ApiResponse.ok(analytics.topBooks(from, to, limit));
	}

	@GetMapping("/kpis")
	ApiResponse<List<Kpi>> kpis(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		return ApiResponse.ok(analytics.kpis(from, to));
	}

	@GetMapping("/new-subscriptions")
	ApiResponse<List<CountByLabel>> newSubscriptions(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
		return ApiResponse.ok(analytics.newSubscriptions(from, to));
	}

	@GetMapping("/overdue-loans")
	ApiResponse<PageResponse<OverdueLoan>> overdueLoans(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "5") int size) {
		return ApiResponse.ok(analytics.overdueLoans(page, size));
	}

	@GetMapping("/recent-payments")
	ApiResponse<List<RecentPayment>> recentPayments(@RequestParam(defaultValue = "8") int limit) {
		return ApiResponse.ok(analytics.recentPayments(limit));
	}

	@GetMapping("/genres")
	ApiResponse<List<CountByLabel>> genres() {
		return ApiResponse.ok(analytics.loansByGenre());
	}

	@GetMapping("/fines")
	ApiResponse<FineStats> fines() {
		return ApiResponse.ok(analytics.fines());
	}

}
