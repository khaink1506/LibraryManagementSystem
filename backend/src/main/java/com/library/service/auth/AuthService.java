package com.library.service.auth;

import com.library.dto.request.auth.ChangePasswordRequest;
import com.library.dto.request.auth.LoginRequest;
import com.library.dto.request.auth.RegisterRequest;
import com.library.dto.request.auth.ResetPasswordRequest;
import com.library.dto.response.auth.AuthTokens;
import com.library.dto.response.user.UserResponse;

public interface AuthService {

	UserResponse register(RegisterRequest request);

	AuthTokens login(LoginRequest request);

	AuthTokens refresh(String rawRefreshToken);

	AuthTokens changePassword(Long userId, ChangePasswordRequest request, String rawRefreshToken);

	void logout(String rawRefreshToken);

	/** Emails a reset link if the email belongs to an enabled account; says nothing either way. */
	void requestPasswordReset(String email);

	/** Sets the new password and signs out every session; the link stops working. */
	void resetPassword(ResetPasswordRequest request);

}
