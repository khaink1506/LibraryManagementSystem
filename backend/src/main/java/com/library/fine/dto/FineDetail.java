package com.library.fine.dto;

import java.time.Instant;
import java.util.List;

import com.library.payment.PaymentMethod;

/** One fine with every successful payment that went to it, oldest first. */
public record FineDetail(FineResponse fine, List<Payment> payments) {

	/**
	 * @param amountMinor the part of the payment that went to this fine (one online payment can cover several)
	 * @param recordedBy the admin who recorded a desk payment; null when the reader paid online
	 */
	public record Payment(String code, PaymentMethod method, long amountMinor, Instant createdAt, String recordedBy,
			String note) {
	}

}
