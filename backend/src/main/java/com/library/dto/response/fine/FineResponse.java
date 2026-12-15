package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.FineStatus;

// paidMinor: paid by the reader so far; still owed = amountMinor - paidMinor while UNPAID
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FineResponse {

	private Long id;
	private Long loanId;
	private Long userId;
	private String userName;
	private String userEmail;
	private Long bookId;
	private String bookTitle;
	private int overdueDays;
	private long ratePerDayMinor;
	private long amountMinor;
	private long paidMinor;
	private FineStatus status;
	private Instant createdAt;
	private Instant waivedAt;
	private String waiveReason;
}
