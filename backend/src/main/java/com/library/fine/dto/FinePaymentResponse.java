package com.library.fine.dto;

import java.time.Instant;
import java.util.List;

import com.library.fine.FinePayment;
import com.library.payment.PaymentMethod;

// a checkout attempt; items is empty for FAILED ones
public record FinePaymentResponse(String code, PaymentMethod method, long amountMinor, FinePayment.Status status,
		String cardLast4, Instant createdAt, List<Item> items) {

	public record Item(Long fineId, String bookTitle, int overdueDays, long amountMinor) {
	}

}
