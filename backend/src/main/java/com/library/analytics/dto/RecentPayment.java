package com.library.analytics.dto;

import java.time.Instant;

// kind: FINE | PLAN; status: SUCCEEDED | FAILED
public record RecentPayment(String code, String kind, String userName, String description, long amountMinor, String status,
		Instant createdAt) {
}
