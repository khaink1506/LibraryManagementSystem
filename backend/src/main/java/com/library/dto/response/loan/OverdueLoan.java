package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

// an ACTIVE loan past its due date; estimatedFineMinor = what returning it today would cost (FineCalculator)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class OverdueLoan {

	private Long loanId;
	private Long userId;
	private String userName;
	private String userEmail;
	private Long bookId;
	private String bookTitle;
	private LocalDate dueDate;
	private long overdueDays;
	private long estimatedFineMinor;
	private Instant lastRemindedAt;
}
