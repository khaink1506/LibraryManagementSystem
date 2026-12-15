package com.library.entity;

import java.time.Duration;
import java.time.Instant;

import com.library.enums.SubscriptionStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "subscriptions")
public class Subscription {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long planId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private SubscriptionStatus status;

	@Column(nullable = false, updatable = false)
	private Instant startsAt;

	private Instant endsAt;

	@Column(updatable = false)
	private Long assignedBy;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected Subscription() {
		// required by JPA
	}

	/** Ends after the plan's duration, or never for a plan without one. */
	public Subscription(Long userId, SubscriptionPlan plan, Instant startsAt, Long assignedBy) {
		this.userId = userId;
		this.planId = plan.getId();
		this.status = SubscriptionStatus.ACTIVE;
		this.startsAt = startsAt;
		this.endsAt = plan.getDurationDays() == null ? null : startsAt.plus(Duration.ofDays(plan.getDurationDays()));
		this.assignedBy = assignedBy;
	}

	public boolean isExpiredAt(Instant now) {
		return endsAt != null && !endsAt.isAfter(now);
	}

	/** Same plan bought again: the new period starts when the current one ends, so no paid day is lost. */
	public void extend(int days) {
		this.endsAt = endsAt.plus(Duration.ofDays(days));
	}

	public void expire() {
		this.status = SubscriptionStatus.EXPIRED;
	}

	public void cancel() {
		this.status = SubscriptionStatus.CANCELLED;
	}

	public Long getAssignedBy() {
		return assignedBy;
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public Long getPlanId() {
		return planId;
	}

	public SubscriptionStatus getStatus() {
		return status;
	}

	public Instant getStartsAt() {
		return startsAt;
	}

	public Instant getEndsAt() {
		return endsAt;
	}

}
