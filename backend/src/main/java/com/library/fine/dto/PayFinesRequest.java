package com.library.fine.dto;

import java.util.List;

import com.library.payment.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/**
 * @param fineIds the fines to pay; the amount is applied to them oldest first
 * @param cardLast4 only the last 4 digits ever reach the server (the simulated checkout keeps the rest in the browser)
 */
public record PayFinesRequest(
		@NotEmpty(message = "Chọn ít nhất một khoản phạt")
		List<Long> fineIds,

		@NotNull(message = "Nhập số tiền")
		@Positive(message = "Số tiền phải lớn hơn 0")
		Long amountMinor,

		@NotNull(message = "Chọn phương thức thanh toán")
		PaymentMethod method,

		@Pattern(regexp = "\\d{4}", message = "Số thẻ không hợp lệ")
		String cardLast4) {

	@AssertTrue(message = "Nhập số thẻ")
	boolean isCardGiven() {
		return method != PaymentMethod.CARD || cardLast4 != null;
	}

	// CASH/TRANSFER are recorded by staff; accepting them here would mark fines paid without any payment
	@AssertTrue(message = "Phương thức thanh toán không hợp lệ")
	boolean isOnlineMethod() {
		return method == null || method.isOnline();
	}

}
