package com.library.dto.response.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

import com.library.enums.PaymentMethod;
import com.library.enums.PaymentStatus;

// a checkout attempt; items is empty for FAILED ones
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FinePaymentResponse {

	private String code;
	private PaymentMethod method;
	private long amountMinor;
	private PaymentStatus status;
	private String cardLast4;
	private Instant createdAt;
	private List<Item> items;

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Item {

		private Long fineId;
		private String bookTitle;
		private int overdueDays;
		private long amountMinor;
	}

}
