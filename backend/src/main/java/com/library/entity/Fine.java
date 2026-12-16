package com.library.entity;

import java.time.Instant;

import com.library.enums.FineStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "fines")
public class Fine {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long loanId;

	@Column(nullable = false, updatable = false)
	private Long userId;

	// these three grow each day while the book is still out (accrue)
	@Column(nullable = false)
	private int overdueDays;

	@Column(nullable = false)
	private long ratePerDayMinor;

	@Column(nullable = false)
	private long amountMinor;

	@Column(nullable = false)
	private long paidMinor;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private FineStatus status;

	private Long waivedBy;

	private Instant waivedAt;

	private String waiveReason;

	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	// two admins waiving the same fine at once: the second one fails instead of overwriting the reason
	@Version
	private long version;

	protected Fine() {
		// required by JPA
	}

	public static Fine create(Long loanId, Long userId, int overdueDays, long ratePerDayMinor, long amountMinor, Instant now) {
		Fine fine = new Fine();
		fine.loanId = loanId;
		fine.userId = userId;
		fine.overdueDays = overdueDays;
		fine.ratePerDayMinor = ratePerDayMinor;
		fine.amountMinor = amountMinor;
		fine.status = FineStatus.UNPAID;
		fine.createdAt = now;
		return fine;
	}

	/**
	 * Brings a fine of a loan still out up to what is owed as of today (FineAccrualJob, then the return itself). Never
	 * lowers it, so running twice on the same day changes nothing; a waived fine stays as the admin left it.
	 */
	public void accrue(int overdueDays, long ratePerDayMinor, long amountMinor) {
		if (status == FineStatus.WAIVED) {
			return;
		}
		this.overdueDays = Math.max(this.overdueDays, overdueDays);
		if (amountMinor > this.amountMinor) {
			this.ratePerDayMinor = ratePerDayMinor;
			this.amountMinor = amountMinor;
			if (status == FineStatus.PAID) {
				// paid in full earlier, and another late day has been added since
				this.status = FineStatus.UNPAID;
			}
		}
	}

	public void waive(Long adminId, String reason, Instant now) {
		this.status = FineStatus.WAIVED;
		this.waivedBy = adminId;
		this.waiveReason = reason;
		this.waivedAt = now;
	}

	/** Applies up to `amount` to what is still owed; returns the part actually used. */
	public long pay(long amount) {
		long used = Math.min(amount, remainingMinor());
		this.paidMinor += used;
		if (remainingMinor() == 0) {
			this.status = FineStatus.PAID;
		}
		return used;
	}

	public long remainingMinor() {
		return status == FineStatus.UNPAID ? amountMinor - paidMinor : 0;
	}

	public long getPaidMinor() {
		return paidMinor;
	}

	public Long getId() {
		return id;
	}

	public Long getLoanId() {
		return loanId;
	}

	public Long getUserId() {
		return userId;
	}

	public int getOverdueDays() {
		return overdueDays;
	}

	public long getRatePerDayMinor() {
		return ratePerDayMinor;
	}

	public long getAmountMinor() {
		return amountMinor;
	}

	public FineStatus getStatus() {
		return status;
	}

	public Instant getWaivedAt() {
		return waivedAt;
	}

	public String getWaiveReason() {
		return waiveReason;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
