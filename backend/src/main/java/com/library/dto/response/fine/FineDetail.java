package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

import com.library.enums.PaymentMethod;

/** One fine with every successful payment that went to it, oldest first. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FineDetail {

	private FineResponse fine;
	private List<Payment> payments;

	/**
	 * @param amountMinor the part of the payment that went to this fine (one online payment can cover several)
	 * @param recordedBy the admin who recorded a desk payment; null when the reader paid online
	 */
	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Payment {

		private String code;
		private PaymentMethod method;
		private long amountMinor;
		private Instant createdAt;
		private String recordedBy;
		private String note;
	}

}
