package com.library.service.loan.impl;

import java.util.List;

import com.library.enums.ReminderKind;
import com.library.service.loan.LoanReminderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Once a day, emails readers whose books are due soon or overdue. Running it again the same day sends nothing new:
 * every reminder is recorded before it is queued.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LoanReminderJob {

	private final LoanReminderService reminders;

	@Scheduled(cron = "${app.reminders.cron}", zone = "${app.zone:Asia/Ho_Chi_Minh}")
	public void sendReminders() {
		remindAll(reminders.dueSoonLoanIds(), ReminderKind.DUE_SOON);
		remindAll(reminders.overdueLoanIds(), ReminderKind.OVERDUE);
	}

	private void remindAll(List<Long> loanIds, ReminderKind kind) {
		for (Long loanId : loanIds) {
			try {
				reminders.remind(loanId, kind);
			}
			catch (RuntimeException ex) {
				// nothing was recorded (the transaction rolled back), so the next run tries again
				log.warn("Could not send the {} reminder of loan {}", kind, loanId, ex);
			}
		}
	}

}
