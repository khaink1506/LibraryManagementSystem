package com.library.membership.dto;

import java.time.Instant;

import com.library.membership.SubscriptionPayment;
import com.library.payment.PaymentMethod;

// subscription: the reader's plan after a SUCCEEDED purchase, null when the payment FAILED
public record PurchaseResponse(String code, String planName, SubscriptionPayment.Billing billing, int periods,
		PaymentMethod method, long amountMinor, SubscriptionPayment.Status status, String cardLast4, Instant createdAt,
		SubscriptionResponse subscription) {
}
