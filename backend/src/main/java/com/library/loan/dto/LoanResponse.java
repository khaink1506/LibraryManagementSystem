package com.library.loan.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.library.loan.LoanStatus;
import com.library.loan.ReturnCondition;

/**
 * @param overdue derived: still ACTIVE and the due date is before today (library time zone)
 * @param renewBlockedByQueue someone is waiting for this book, so a renewal would be refused
 * @param lastRemindedAt last "Nhắc trả" sent from the admin dashboard, null if never
 * @param returnCondition null while the loan is active (and for loans returned before conditions were recorded)
 */
public record LoanResponse(Long id, Long userId, Long bookId, String bookTitle, String bookAuthor, String bookCoverUrl,
		Instant borrowedAt, LocalDate dueDate, Instant returnedAt, int renewCount, LoanStatus status, boolean overdue,
		boolean renewBlockedByQueue, Instant lastRemindedAt, ReturnCondition returnCondition) {
}
