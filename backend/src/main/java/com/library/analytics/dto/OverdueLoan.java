package com.library.analytics.dto;

import java.time.Instant;
import java.time.LocalDate;

// an ACTIVE loan past its due date; estimatedFineMinor = what returning it today would cost (FineCalculator)
public record OverdueLoan(Long loanId, Long userId, String userName, String userEmail, Long bookId, String bookTitle,
		LocalDate dueDate, long overdueDays, long estimatedFineMinor, Instant lastRemindedAt) {
}
