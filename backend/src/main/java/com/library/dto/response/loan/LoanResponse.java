package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

import com.library.enums.LoanStatus;
import com.library.enums.ReturnCondition;

/**
 * @param overdue derived: still ACTIVE and the due date is before today (library time zone)
 * @param renewBlockedByQueue someone is waiting for this book, so a renewal would be refused
 * @param lastRemindedAt last "Nhắc trả" sent from the admin dashboard, null if never
 * @param returnCondition null while the loan is active (and for loans returned before conditions were recorded)
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoanResponse {

	private Long id;
	private Long userId;
	private Long bookId;
	private String bookTitle;
	private String bookAuthor;
	private String bookCoverUrl;
	private Instant borrowedAt;
	private LocalDate dueDate;
	private Instant returnedAt;
	private int renewCount;
	private LoanStatus status;
	private boolean overdue;
	private boolean renewBlockedByQueue;
	private Instant lastRemindedAt;
	private ReturnCondition returnCondition;
}
