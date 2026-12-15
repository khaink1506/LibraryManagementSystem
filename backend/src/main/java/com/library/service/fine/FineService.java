package com.library.service.fine;

import java.util.Collection;
import java.util.Map;

import com.library.dto.response.fine.FineDetail;
import com.library.dto.response.fine.FineResponse;
import com.library.dto.response.fine.FineSummary;
import com.library.dto.response.fine.MyFinesResponse;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Loan;
import com.library.enums.FineStatus;
import org.springframework.data.domain.Pageable;

public interface FineService {

	void chargeLateReturn(Loan loan);

	void assertBelowBlockThreshold(Long userId);

	MyFinesResponse myFines(Long userId);

	PageResponse<FineResponse> list(FineStatus status, Long userId, Pageable pageable);

	FineResponse waive(Long fineId, String reason, Long adminId);

	FineSummary summary();

	FineDetail detail(Long fineId);

	Map<Long, Long> amountsFor(Collection<Loan> list);

}
