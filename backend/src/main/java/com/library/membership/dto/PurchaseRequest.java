package com.library.membership.dto;

import com.library.membership.SubscriptionPayment;
import com.library.payment.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// the price is never sent: the server computes it from the plan and the billing choice
public record PurchaseRequest(
		@NotNull(message = "Chọn gói")
		Long planId,

		@NotNull(message = "Chọn kỳ thanh toán")
		SubscriptionPayment.Billing billing,

		@NotNull(message = "Chọn phương thức thanh toán")
		PaymentMethod method,

		@Pattern(regexp = "\\d{4}", message = "Số thẻ không hợp lệ")
		String cardLast4) {

	@AssertTrue(message = "Nhập số thẻ")
	boolean isCardGiven() {
		return method != PaymentMethod.CARD || cardLast4 != null;
	}

	// desk methods exist for fines only; a plan bought "in cash" here would be a free plan
	@AssertTrue(message = "Phương thức thanh toán không hợp lệ")
	boolean isOnlineMethod() {
		return method == null || method.isOnline();
	}

}
