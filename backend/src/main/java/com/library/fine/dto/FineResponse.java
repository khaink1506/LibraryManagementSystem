package com.library.fine.dto;

import java.time.Instant;

import com.library.fine.FineStatus;

// paidMinor: paid by the reader so far; still owed = amountMinor - paidMinor while UNPAID
public record FineResponse(Long id, Long loanId, Long userId, String userName, String userEmail, Long bookId,
		String bookTitle, int overdueDays, long ratePerDayMinor, long amountMinor, long paidMinor, FineStatus status,
		Instant createdAt, Instant waivedAt, String waiveReason) {
}
