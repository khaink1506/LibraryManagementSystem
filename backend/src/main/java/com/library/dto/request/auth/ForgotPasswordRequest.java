package com.library.dto.request.auth;

import java.util.Locale;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ForgotPasswordRequest {

	@NotBlank(message = "Email không được để trống")
	@Email(message = "Email không hợp lệ")
	@Size(max = 255, message = "Email tối đa 255 ký tự")
	private String email;

	// same normalization as RegisterRequest, so the account is found however the email was typed
	public void setEmail(String email) {
		this.email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
	}

}
