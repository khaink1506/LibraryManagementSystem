package com.library.dto.request.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.nio.charset.StandardCharsets;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChangePasswordRequest {

	@NotBlank(message = "Nhập mật khẩu hiện tại")
	private String currentPassword;

	@NotBlank(message = "Nhập mật khẩu mới")
	@Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự")
	private String newPassword;

	// BCrypt only reads 72 BYTES (same rule as RegisterRequest)
	@AssertTrue(message = "Mật khẩu quá dài (tối đa 72 byte)")
	boolean isNewPasswordWithinBcryptLimit() {
		return newPassword == null || newPassword.getBytes(StandardCharsets.UTF_8).length <= 72;
	}

}
