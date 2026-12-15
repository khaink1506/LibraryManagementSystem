package com.library.dto.request.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.Locale;

import jakarta.validation.constraints.NotBlank;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

	@NotBlank(message = "Email không được để trống")
	private String email;

	@NotBlank(message = "Mật khẩu không được để trống")
	private String password;

	// false: the refresh cookie ends with the browser session; missing (older clients) counts as true
	private Boolean rememberMe;

	public void setEmail(String email) {
		email = email == null ? null : email.strip().toLowerCase(Locale.ROOT);
		this.email = email;
	}

	public void setRememberMe(Boolean rememberMe) {
		rememberMe = rememberMe == null || rememberMe;
		this.rememberMe = rememberMe;
	}

}
