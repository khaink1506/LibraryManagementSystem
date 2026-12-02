package com.library.fine.dto;

import java.time.LocalDate;

/** What a book still out would cost if it came back today; not stored. */
public record EstimatedFine(Long loanId, Long bookId, String bookTitle, LocalDate dueDate, long overdueDays,
		long amountMinor) {
}
