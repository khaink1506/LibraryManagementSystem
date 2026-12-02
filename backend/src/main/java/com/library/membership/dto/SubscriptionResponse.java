package com.library.membership.dto;

import java.time.Instant;

import com.library.membership.SubscriptionStatus;

/**
 * @param endsAt null = never expires
 */
public record SubscriptionResponse(Long id, PlanResponse plan, SubscriptionStatus status, Instant startsAt, Instant endsAt) {
}
