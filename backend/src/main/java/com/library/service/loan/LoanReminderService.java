package com.library.service.loan;

import java.util.List;

import com.library.enums.ReminderKind;

/** Reminder emails about loans, each sent at most once (see loan_email_reminders). */
public interface LoanReminderService {

	/** Loans due within app.reminders.days-before days (today included). */
	List<Long> dueSoonLoanIds();

	List<Long> overdueLoanIds();

	/** Queues the reminder in its own transaction, unless it was already sent or no longer applies. */
	void remind(Long loanId, ReminderKind kind);

}
