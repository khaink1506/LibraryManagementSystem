package com.library.dto.response.auth;

import com.library.dto.response.user.UserResponse;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * @param expiresIn access token lifetime in seconds
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

	private String accessToken;
	private long expiresIn;
	private UserResponse user;
}
