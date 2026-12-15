package com.library.dto.response.membership;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.SubscriptionStatus;

/**
 * One reader subscription in the admin list.
 *
 * @param status as it is now: an ACTIVE row past its end date is shown EXPIRED (expiry is applied lazily, when the
 *     reader next uses the library)
 * @param endsAt null = never expires (the default plan)
 * @param assignedBy the admin who assigned it; null when the reader bought it or got the default plan
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionRow {

	private Long id;
	private Long userId;
	private String memberName;
	private String memberEmail;
	private String memberAvatarUrl;
	private Long planId;
	private String planName;
	private boolean defaultPlan;
	private SubscriptionStatus status;
	private Instant startsAt;
	private Instant endsAt;
	private String assignedBy;
}
