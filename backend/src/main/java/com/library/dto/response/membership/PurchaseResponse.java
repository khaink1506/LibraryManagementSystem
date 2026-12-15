package com.library.dto.response.membership;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.BillingCycle;
import com.library.enums.PaymentMethod;
import com.library.enums.PaymentStatus;

// subscription: the reader's plan after a SUCCEEDED purchase, null when the payment FAILED
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseResponse {

	private String code;
	private String planName;
	private BillingCycle billing;
	private int periods;
	private PaymentMethod method;
	private long amountMinor;
	private PaymentStatus status;
	private String cardLast4;
	private Instant createdAt;
	private SubscriptionResponse subscription;
}
