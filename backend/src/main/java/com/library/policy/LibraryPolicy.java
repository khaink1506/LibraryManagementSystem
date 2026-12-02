package com.library.policy;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * Library-wide business settings: a single row (id = 1), edited by admins. Money is in VND (whole đồng).
 */
@Entity
@Table(name = "library_policy")
public class LibraryPolicy {

	public static final byte ID = 1;

	@Id
	private Byte id;

	@Column(nullable = false)
	private int holdPeriodDays;

	@Column(nullable = false)
	private long finePerDayMinor;

	@Column(nullable = false)
	private int fineGraceDays;

	@Column(nullable = false)
	private long fineCapMinor;

	@Column(nullable = false)
	private long borrowBlockThresholdMinor;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	private Long updatedBy;

	protected LibraryPolicy() {
		// required by JPA
	}

	public void update(int holdPeriodDays, long finePerDayMinor, int fineGraceDays, long fineCapMinor,
			long borrowBlockThresholdMinor, Long updatedBy) {
		this.holdPeriodDays = holdPeriodDays;
		this.finePerDayMinor = finePerDayMinor;
		this.fineGraceDays = fineGraceDays;
		this.fineCapMinor = fineCapMinor;
		this.borrowBlockThresholdMinor = borrowBlockThresholdMinor;
		this.updatedBy = updatedBy;
	}

	public int getHoldPeriodDays() {
		return holdPeriodDays;
	}

	public long getFinePerDayMinor() {
		return finePerDayMinor;
	}

	public int getFineGraceDays() {
		return fineGraceDays;
	}

	public long getFineCapMinor() {
		return fineCapMinor;
	}

	public long getBorrowBlockThresholdMinor() {
		return borrowBlockThresholdMinor;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
