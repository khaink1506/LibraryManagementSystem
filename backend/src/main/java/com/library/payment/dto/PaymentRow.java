package com.library.payment.dto;

import java.time.Instant;

import com.library.payment.PaymentHistoryController.Kind;
import com.library.payment.PaymentMethod;

/**
 * One fine or plan payment in the admin list.
 *
 * @param description e.g. "Tiền phạt · 2 khoản" or "Gói Premium · 1 năm"
 * @param status SUCCEEDED | FAILED (the simulated gateway answers at once: nothing is ever pending or refunded)
 * @param desk recorded by staff at the desk (cash / transfer) rather than paid online by the reader
 */
public record PaymentRow(String code, Kind kind, Long userId, String memberName, String memberEmail, String memberAvatarUrl,
		String description, long amountMinor, PaymentMethod method, String cardLast4, String status, boolean desk,
		Instant createdAt) {
}
