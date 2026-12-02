package com.library.membership;

import java.time.Instant;

import com.library.payment.PaymentMethod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A reader's attempt to buy or renew a plan through the simulated gateway; immutable once saved. */
@Entity
@Table(name = "subscription_payments")
public class SubscriptionPayment {

	public enum Billing {
		/** one plan period at the plan price */
		PERIOD,
		/** 12 periods at 20% off */
		YEAR
	}

	public enum Status {
		SUCCEEDED, FAILED
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long planId;

	@Column(nullable = false, updatable = false, length = 32)
	private String code;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private Billing billing;

	@Column(nullable = false, updatable = false)
	private int periods;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private PaymentMethod method;

	@Column(nullable = false, updatable = false)
	private long amountMinor;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private Status status;

	@Column(updatable = false, columnDefinition = "char(4)")
	private String cardLast4;

	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected SubscriptionPayment() {
		// required by JPA
	}

	public SubscriptionPayment(Long userId, Long planId, String code, Billing billing, int periods, PaymentMethod method,
			long amountMinor, Status status, String cardLast4, Instant now) {
		this.userId = userId;
		this.planId = planId;
		this.code = code;
		this.billing = billing;
		this.periods = periods;
		this.method = method;
		this.amountMinor = amountMinor;
		this.status = status;
		this.cardLast4 = cardLast4;
		this.createdAt = now;
	}

	public Long getPlanId() {
		return planId;
	}

	public String getCode() {
		return code;
	}

	public Billing getBilling() {
		return billing;
	}

	public int getPeriods() {
		return periods;
	}

	public PaymentMethod getMethod() {
		return method;
	}

	public long getAmountMinor() {
		return amountMinor;
	}

	public Status getStatus() {
		return status;
	}

	public String getCardLast4() {
		return cardLast4;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
