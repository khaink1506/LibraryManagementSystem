package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

// kind: FINE | PLAN; status: SUCCEEDED | FAILED
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RecentPayment {

	private String code;
	private String kind;
	private String userName;
	private String description;
	private long amountMinor;
	private String status;
	private Instant createdAt;
}
