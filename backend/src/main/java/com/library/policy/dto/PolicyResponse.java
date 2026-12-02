package com.library.policy.dto;

import java.time.Instant;

public record PolicyResponse(int holdPeriodDays, long finePerDayMinor, int fineGraceDays, long fineCapMinor,
		long borrowBlockThresholdMinor, Instant updatedAt) {
}
