package com.library.dto.request.membership;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import com.library.enums.BillingCycle;
import com.library.enums.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// the price is never sent: the server computes it from the plan and the billing choice
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseRequest {

	@NotNull(message = "Chọn gói")
	private Long planId;

	@NotNull(message = "Chọn kỳ thanh toán")
	private BillingCycle billing;

	@NotNull(message = "Chọn phương thức thanh toán")
	private PaymentMethod method;

	@Pattern(regexp = "\\d{4}", message = "Số thẻ không hợp lệ")
	private String cardLast4;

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
