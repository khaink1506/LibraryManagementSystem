package com.library.dto.response.membership;

import java.time.Instant;

import com.library.enums.SubscriptionStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * @param endsAt null = never expires
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionResponse {

	private Long id;
	private PlanResponse plan;
	private SubscriptionStatus status;
	private Instant startsAt;
	private Instant endsAt;

}
