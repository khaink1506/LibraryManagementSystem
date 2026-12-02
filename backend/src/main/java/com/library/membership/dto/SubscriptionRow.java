package com.library.membership.dto;

import java.time.Instant;

import com.library.membership.SubscriptionStatus;

/**
 * One reader subscription in the admin list.
 *
 * @param status as it is now: an ACTIVE row past its end date is shown EXPIRED (expiry is applied lazily, when the
 *     reader next uses the library)
 * @param endsAt null = never expires (the default plan)
 * @param assignedBy the admin who assigned it; null when the reader bought it or got the default plan
 */
public record SubscriptionRow(Long id, Long userId, String memberName, String memberEmail, String memberAvatarUrl, Long planId,
		String planName, boolean defaultPlan, SubscriptionStatus status, Instant startsAt, Instant endsAt, String assignedBy) {
}
