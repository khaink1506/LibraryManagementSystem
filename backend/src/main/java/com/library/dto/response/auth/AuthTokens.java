package com.library.dto.response.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * What a successful login/refresh produces: the JSON body, and the raw refresh token the controller puts in a cookie.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AuthTokens {

	private LoginResponse body;
	private String refreshToken;
	private boolean persistent;
}
