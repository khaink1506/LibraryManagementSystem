package com.library.dto.request.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import com.library.enums.PaymentMethod;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** A payment an admin received at the desk for one fine; part of what is owed is allowed. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RecordPaymentRequest {

	@NotNull(message = "Nhập số tiền")
	@Positive(message = "Số tiền phải lớn hơn 0")
	private Long amountMinor;

	@NotNull(message = "Chọn phương thức thanh toán")
	private PaymentMethod method;

	@Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
	private String note;

	public void setNote(String note) {
		note = note == null || note.isBlank() ? null : note.strip();
		this.note = note;
	}

	@AssertTrue(message = "Tại quầy chỉ ghi nhận tiền mặt hoặc chuyển khoản")
	boolean isDeskMethod() {
		return method == null || !method.isOnline();
	}

}
