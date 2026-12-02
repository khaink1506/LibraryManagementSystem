package com.library.auth.dto;

import java.util.Locale;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
		@NotBlank(message = "Email không được để trống")
		String email,

		@NotBlank(message = "Mật khẩu không được để trống")
		String password,

		// false: the refresh cookie ends with the browser session; missing (older clients) counts as true
		Boolean rememberMe) {

	public LoginRequest {
		email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
		rememberMe = rememberMe == null || rememberMe;
	}

}
