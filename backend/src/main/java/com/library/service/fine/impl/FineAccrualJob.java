package com.library.service.fine.impl;

import com.library.service.fine.FineService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Once a day, brings the fine of every overdue loan up to that day, so fines show up (and count toward the borrowing
 * block) while the book is still out. Safe to run any number of times: each run sets the amount owed as of today
 * instead of adding to it. Each loan is its own transaction (through the service proxy), so one failure does not undo
 * the others.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class FineAccrualJob {

	private final FineService fineService;

	// zone: the library's own day (LibraryTime), not the server's
	@Scheduled(cron = "${app.fines.accrual-cron}", zone = "${app.zone:Asia/Ho_Chi_Minh}")
	public void accrueFines() {
		int failed = 0;
		for (Long loanId : fineService.overdueLoanIds()) {
			try {
				fineService.accrue(loanId);
			}
			catch (RuntimeException ex) {
				// caught up on the next run: the amount is computed from the due date, not added per run
				failed++;
				log.warn("Could not accrue the fine of loan {}", loanId, ex);
			}
		}
		if (failed > 0) {
			log.warn("Fine accrual finished with {} failed loans", failed);
		}
	}

}
