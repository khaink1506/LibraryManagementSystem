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
	private ReturnCondition returnCondition;
}
