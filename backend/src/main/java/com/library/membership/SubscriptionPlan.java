package com.library.membership;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "subscription_plans")
public class SubscriptionPlan {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private String code;

	@Column(nullable = false)
	private String name;

	@Column(length = 1000)
	private String description;

	@Column(nullable = false)
	private long priceMinor;

	// set by the admin; null = automatic yearly price
	private Long yearlyPriceMinor;

	private Integer durationDays;

	@Column(nullable = false)
	private int maxActiveLoans;

	@Column(nullable = false)
	private int loanPeriodDays;

	@Column(nullable = false)
	private int maxRenewals;

	@Column(nullable = false)
	private int maxActiveReservations;

	// only the seeded FREE plan is default; never changed from the API
	@Column(name = "is_default", nullable = false, updatable = false)
	private boolean defaultPlan;

	@Column(nullable = false)
	private boolean active;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected SubscriptionPlan() {
		// required by JPA
	}

	public SubscriptionPlan(String code) {
		this.code = code;
		this.active = true;
	}

	/** @param yearlyPriceMinor null = automatic (see MembershipMapper.yearlyPrice) */
	public void update(String name, String description, long priceMinor, Long yearlyPriceMinor, Integer durationDays,
			int maxActiveLoans, int loanPeriodDays, int maxRenewals, int maxActiveReservations, boolean active) {
		this.name = name;
		this.description = description;
		this.priceMinor = priceMinor;
		this.yearlyPriceMinor = yearlyPriceMinor;
		this.durationDays = durationDays;
		this.maxActiveLoans = maxActiveLoans;
		this.loanPeriodDays = loanPeriodDays;
		this.maxRenewals = maxRenewals;
		this.maxActiveReservations = maxActiveReservations;
		this.active = active;
	}

	public Long getId() {
		return id;
	}

	public String getCode() {
		return code;
	}

	public String getName() {
		return name;
	}

	public String getDescription() {
		return description;
	}

	public long getPriceMinor() {
		return priceMinor;
	}

	/** null when the yearly price is the automatic one */
	public Long getYearlyPriceMinor() {
		return yearlyPriceMinor;
	}

	public Integer getDurationDays() {
		return durationDays;
	}

	public int getMaxActiveLoans() {
		return maxActiveLoans;
	}

	public int getLoanPeriodDays() {
		return loanPeriodDays;
	}

	public int getMaxRenewals() {
		return maxRenewals;
	}

	public int getMaxActiveReservations() {
		return maxActiveReservations;
	}

	public boolean isDefaultPlan() {
		return defaultPlan;
	}

	public boolean isActive() {
		return active;
	}

}
