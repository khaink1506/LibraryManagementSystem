package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/** What a book still out would cost if it came back today; not stored. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EstimatedFine {

	private Long loanId;
	private Long bookId;
	private String bookTitle;
	private LocalDate dueDate;
	private long overdueDays;
	private long amountMinor;
}
