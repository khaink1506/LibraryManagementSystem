package com.library.dto.response.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.PaymentKind;
import com.library.enums.PaymentMethod;

/** One row of a reader's payment history. status: SUCCEEDED | FAILED, the same values in both payment tables. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRecord {

	private String code;
	private PaymentKind kind;
	private String description;
	private PaymentMethod method;
	private String cardLast4;
	private long amountMinor;
	private String status;
	private Instant createdAt;
}
