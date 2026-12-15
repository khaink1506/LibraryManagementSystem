package com.library.service.analytics;

import java.time.LocalDate;
import java.util.List;

import com.library.dto.response.analytics.CountByLabel;
import com.library.dto.response.analytics.DailyLoans;
import com.library.dto.response.fine.FineStats;
import com.library.dto.response.analytics.Kpi;
import com.library.dto.response.loan.OverdueLoan;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.analytics.RecentPayment;
import com.library.dto.response.analytics.Summary;
import com.library.dto.response.analytics.TopBook;

public interface AnalyticsService {

	Summary summary();

	List<DailyLoans> loansTrend(LocalDate from, LocalDate to);

	List<Kpi> kpis(LocalDate from, LocalDate to);

	List<CountByLabel> newSubscriptions(LocalDate from, LocalDate to);

	List<TopBook> topBooks(LocalDate from, LocalDate to, int limit);

	PageResponse<OverdueLoan> overdueLoans(int page, int size);

	List<RecentPayment> recentPayments(int limit);

	List<CountByLabel> loansByGenre();

	FineStats fines();

}
