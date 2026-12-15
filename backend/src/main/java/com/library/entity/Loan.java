package com.library.entity;

import java.time.Instant;
import java.time.LocalDate;

import com.library.enums.LoanStatus;
import com.library.enums.ReturnCondition;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * ACTIVE -> RETURNED (final). Overdue is derived from the due date, never stored.
 */
@Entity
@Table(name = "loans")
public class Loan {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long bookId;

	@Column(updatable = false)
	private Long reservationId;

	@Column(nullable = false, updatable = false)
	private Long issuedBy;

	private Long returnedTo;

	@Column(nullable = false, updatable = false)
	private Instant borrowedAt;

	@Column(nullable = false)
	private LocalDate dueDate;

	private Instant returnedAt;

	// last "Nhắc trả" from the admin dashboard
	private Instant lastRemindedAt;

	@Column(nullable = false)
	private int renewCount;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private LoanStatus status;

	@Enumerated(EnumType.STRING)
	private ReturnCondition returnCondition;

	// a second "return" of the same loan from another desk fails here instead of returning the copy twice
	@Version
	private long version;

	protected Loan() {
		// required by JPA
	}

	/** @param reservationId the hold the copy came from, or null for a copy taken from the shelf */
	public static Loan issue(Long userId, Long bookId, Long reservationId, Long issuedBy, Instant now, LocalDate dueDate) {
		Loan loan = new Loan();
		loan.userId = userId;
		loan.bookId = bookId;
		loan.reservationId = reservationId;
		loan.issuedBy = issuedBy;
		loan.borrowedAt = now;
		loan.dueDate = dueDate;
		loan.status = LoanStatus.ACTIVE;
		return loan;
	}

	public boolean isOverdueOn(LocalDate today) {
		return status == LoanStatus.ACTIVE && today.isAfter(dueDate);
	}

	/** The new period starts at the current due date, not today: renewing early never loses days. */
	public void renew(int loanPeriodDays) {
		this.dueDate = dueDate.plusDays(loanPeriodDays);
		this.renewCount++;
	}

	public void markReturned(Instant now, Long librarianId, ReturnCondition condition) {
		if (status != LoanStatus.ACTIVE) {
			throw new IllegalStateException("Loan " + id + " is already returned");
		}
		this.status = LoanStatus.RETURNED;
		this.returnedAt = now;
		this.returnedTo = librarianId;
		this.returnCondition = condition;
	}

	public ReturnCondition getReturnCondition() {
		return returnCondition;
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public Long getBookId() {
		return bookId;
	}

	public Instant getBorrowedAt() {
		return borrowedAt;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public Instant getReturnedAt() {
		return returnedAt;
	}

	public Instant getLastRemindedAt() {
		return lastRemindedAt;
	}

	public void markReminded(Instant now) {
		this.lastRemindedAt = now;
	}

	public int getRenewCount() {
		return renewCount;
	}

	public LoanStatus getStatus() {
		return status;
	}

}
