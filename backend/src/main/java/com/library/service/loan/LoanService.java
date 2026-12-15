package com.library.service.loan;

import java.time.LocalDate;
import java.util.List;

import com.library.dto.response.loan.DeskLoanRow;
import com.library.dto.response.loan.LoanResponse;
import com.library.dto.response.common.PageResponse;
import com.library.enums.LoanStatus;
import com.library.enums.LoanTab;
import com.library.enums.ReturnCondition;
import org.springframework.data.domain.Pageable;

public interface LoanService {

	LoanResponse checkout(Long userId, Long bookId, Long librarianId);

	LoanResponse returnLoan(Long loanId, Long librarianId, ReturnCondition condition);

	PageResponse<DeskLoanRow> deskLoans(LoanTab tab, Long userId, String q, LocalDate borrowedFrom, LocalDate borrowedTo,
			Pageable pageable);

	LoanResponse remind(Long loanId);

	LoanResponse renew(Long loanId, Long requesterId);

	PageResponse<LoanResponse> myLoans(Long userId, LoanStatus status, Pageable pageable);

	List<LoanResponse> activeLoans(Long userId);

}
