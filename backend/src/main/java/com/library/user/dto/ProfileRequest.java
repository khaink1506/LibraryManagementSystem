package com.library.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// same rules as sign-up for the name and phone (RegisterRequest)
public record ProfileRequest(
		@NotBlank(message = "Họ tên không được để trống")
		@Size(max = 150, message = "Họ tên tối đa 150 ký tự")
		String fullName,

		@Pattern(regexp = "(0|\\+84)\\d{9}", message = "Số điện thoại không hợp lệ")
		String phone,

		@Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
		String address) {

	public ProfileRequest {
		fullName = fullName == null ? null : fullName.strip();
		// "090 123.4567" and "0901234567" are the same number; blank means not given
		phone = phone == null ? null : phone.replaceAll("[\\s.-]", "");
		phone = phone == null || phone.isEmpty() ? null : phone;
		address = address == null || address.isBlank() ? null : address.strip();
	}

}
