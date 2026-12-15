package com.library.dto.response.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.PaymentKind;
import com.library.enums.PaymentMethod;

/**
 * One fine or plan payment in the admin list.
 *
 * @param description e.g. "Tiền phạt · 2 khoản" or "Gói Premium · 1 năm"
 * @param status SUCCEEDED | FAILED (the simulated gateway answers at once: nothing is ever pending or refunded)
 * @param desk recorded by staff at the desk (cash / transfer) rather than paid online by the reader
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRow {

	private String code;
	private PaymentKind kind;
	private Long userId;
	private String memberName;
	private String memberEmail;
	private String memberAvatarUrl;
	private String description;
	private long amountMinor;
	private PaymentMethod method;
	private String cardLast4;
	private String status;
	private boolean desk;
	private Instant createdAt;
}
