package com.library.service.loan.impl;

import com.library.dto.response.membership.PlanResponse;
import com.library.enums.LoanStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.loan.LoanRepository;
import com.library.service.fine.FineService;
import com.library.util.LibraryTime;
import org.springframework.stereotype.Component;

/**
 * Read-only eligibility checks shared by lending and reservations. Kept apart from LoanService so the reservation
 * module can use them without the two services depending on each other.
 */
@Component
public class BorrowingRules {

	private final LoanRepository loans;
	private final LibraryTime time;
	private final FineService fineService;

	public BorrowingRules(LoanRepository loans, LibraryTime time, FineService fineService) {
		this.loans = loans;
		this.time = time;
		this.fineService = fineService;
	}

	/** Overdue books and unpaid fines above the policy threshold both block new loans and reservations. */
	public void assertInGoodStanding(Long userId) {
		assertNoOverdueLoans(userId);
		fineService.assertBelowBlockThreshold(userId);
	}

	/** A reader with an overdue book must return it before borrowing or reserving anything else. */
	public void assertNoOverdueLoans(Long userId) {
		if (loans.existsByUserIdAndStatusAndDueDateBefore(userId, LoanStatus.ACTIVE, time.today())) {
			throw new BusinessException(ErrorCode.HAS_OVERDUE_LOANS);
		}
	}

	public void assertNotBorrowing(Long userId, Long bookId) {
		if (loans.existsByUserIdAndBookIdAndStatus(userId, bookId, LoanStatus.ACTIVE)) {
			throw new BusinessException(ErrorCode.ALREADY_BORROWING);
		}
	}

	/** After a downgrade, books already lent stay lent; only new loans are blocked until the count drops. */
	public void assertLoanSlotFree(Long userId, PlanResponse plan) {
		if (loans.countByUserIdAndStatus(userId, LoanStatus.ACTIVE) >= plan.getMaxActiveLoans()) {
			throw new BusinessException(ErrorCode.LOAN_LIMIT_REACHED);
		}
	}

}
