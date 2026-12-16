package com.library.dto.request.auth;

import java.nio.charset.StandardCharsets;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** @param token the raw token from the emailed link */
@Getter
@Setter
@NoArgsConstructor
public class ResetPasswordRequest {

	@NotBlank(message = "Thiếu mã đặt lại mật khẩu")
	@Size(max = 100, message = "Mã đặt lại mật khẩu không hợp lệ")
	private String token;

	@NotBlank(message = "Nhập mật khẩu mới")
	@Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự")
	private String newPassword;

	// BCrypt only reads 72 BYTES (same rule as RegisterRequest)
	@AssertTrue(message = "Mật khẩu quá dài (tối đa 72 byte)")
	boolean isNewPasswordWithinBcryptLimit() {
		return newPassword == null || newPassword.getBytes(StandardCharsets.UTF_8).length <= 72;
	}

}
