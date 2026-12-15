package com.library.dto.request.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

import com.library.enums.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/**
 * @param fineIds the fines to pay; the amount is applied to them oldest first
 * @param cardLast4 only the last 4 digits ever reach the server (the simulated checkout keeps the rest in the browser)
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PayFinesRequest {

	@NotEmpty(message = "Chọn ít nhất một khoản phạt")
	private List<Long> fineIds;

	@NotNull(message = "Nhập số tiền")
	@Positive(message = "Số tiền phải lớn hơn 0")
	private Long amountMinor;

	@NotNull(message = "Chọn phương thức thanh toán")
	private PaymentMethod method;

	@Pattern(regexp = "\\d{4}", message = "Số thẻ không hợp lệ")
	private String cardLast4;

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
