package com.library.enums;

/** Reminder emails about a loan; stored in loan_email_reminders so each is sent once. */
public enum ReminderKind {
	/** the due date is within app.reminders.days-before days */
	DUE_SOON,
	/** past the due date: one per day until the book is returned */
	OVERDUE
}
