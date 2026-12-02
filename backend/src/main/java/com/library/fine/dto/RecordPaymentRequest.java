package com.library.fine.dto;

import com.library.payment.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** A payment an admin received at the desk for one fine; part of what is owed is allowed. */
public record RecordPaymentRequest(
		@NotNull(message = "Nhập số tiền")
		@Positive(message = "Số tiền phải lớn hơn 0")
		Long amountMinor,

		@NotNull(message = "Chọn phương thức thanh toán")
		PaymentMethod method,

		@Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
		String note) {

	public RecordPaymentRequest {
		note = note == null || note.isBlank() ? null : note.strip();
	}

	@AssertTrue(message = "Tại quầy chỉ ghi nhận tiền mặt hoặc chuyển khoản")
	boolean isDeskMethod() {
		return method == null || !method.isOnline();
	}

}
