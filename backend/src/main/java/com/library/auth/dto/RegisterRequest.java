package com.library.auth.dto;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "Email không được để trống")
		@Email(message = "Email không hợp lệ")
		@Size(max = 255, message = "Email tối đa 255 ký tự")
		String email,

		@NotBlank(message = "Mật khẩu không được để trống")
		@Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự")
		String password,

		@NotBlank(message = "Họ tên không được để trống")
		@Size(max = 150, message = "Họ tên tối đa 150 ký tự")
		String fullName,

		// optional: Vietnamese number, 0xxxxxxxxx or +84xxxxxxxxx
		@Pattern(regexp = "(0|\\+84)\\d{9}", message = "Số điện thoại không hợp lệ")
		String phone) {

	public RegisterRequest {
		// normalize before validation runs, so "  A@B.com " and "a@b.com" are the same account
		email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
		fullName = fullName == null ? null : fullName.strip();
		// "090 123.4567" and "0901234567" are the same number; blank means not given
		phone = phone == null ? null : phone.replaceAll("[\\s.-]", "");
		phone = phone == null || phone.isEmpty() ? null : phone;
	}

	// BCrypt only reads 72 BYTES and Spring Security rejects longer input; Vietnamese letters take 2-3 bytes each
	@AssertTrue(message = "Mật khẩu quá dài (tối đa 72 byte)")
	boolean isPasswordWithinBcryptLimit() {
		return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
	}

}
