package com.library.dto.response.policy;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PolicyResponse {

	private int holdPeriodDays;
	private long finePerDayMinor;
	private int fineGraceDays;
	private long fineCapMinor;
	private long borrowBlockThresholdMinor;
	private Instant updatedAt;
}
