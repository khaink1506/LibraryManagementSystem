package com.library.controller.auth;

import java.time.Duration;

import com.library.config.JwtProperties;
import com.library.dto.request.auth.ChangePasswordRequest;
import com.library.dto.request.auth.ForgotPasswordRequest;
import com.library.dto.request.auth.ResetPasswordRequest;
import com.library.dto.request.auth.LoginRequest;
import com.library.dto.request.auth.RegisterRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.auth.AuthTokens;
import com.library.dto.response.auth.LoginResponse;
import com.library.dto.response.user.UserResponse;
import com.library.service.auth.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	static final String REFRESH_COOKIE = "refresh_token";

	private final AuthService authService;
	private final JwtProperties jwtProperties;

	public AuthController(AuthService authService, JwtProperties jwtProperties) {
		this.authService = authService;
		this.jwtProperties = jwtProperties;
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
		return ApiResponse.success(authService.register(request));
	}

	@PostMapping("/login")
	ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
		return withRefreshCookie(authService.login(request));
	}

	@PostMapping("/refresh")
	ResponseEntity<ApiResponse<LoginResponse>> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		return withRefreshCookie(authService.refresh(refreshToken));
	}

	// signed in only (SecurityConfig); under /api/auth so the refresh cookie is sent and can be replaced
	@PostMapping("/change-password")
	ResponseEntity<ApiResponse<LoginResponse>> changePassword(@AuthenticationPrincipal Long userId, @Valid @RequestBody ChangePasswordRequest request,
			@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		return withRefreshCookie(authService.changePassword(userId, request, refreshToken));
	}

	// always 202 with the same message, whether or not the email has an account (no account enumeration)
	@PostMapping("/forgot-password")
	@ResponseStatus(HttpStatus.ACCEPTED)
	ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
		authService.requestPasswordReset(request.getEmail());
		return ApiResponse.success(null, "Nếu email đã đăng ký, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút");
	}

	@PostMapping("/reset-password")
	ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
		authService.resetPassword(request);
		return ApiResponse.success(null, "Đã đặt lại mật khẩu, vui lòng đăng nhập lại");
	}

	@PostMapping("/logout")
	ResponseEntity<ApiResponse<Void>> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		authService.logout(refreshToken);
		return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, refreshCookie("", Duration.ZERO).toString()).body(ApiResponse.success());
	}

	private ResponseEntity<ApiResponse<LoginResponse>> withRefreshCookie(AuthTokens tokens) {
		// a negative max-age leaves Max-Age out: the browser drops the cookie when it closes
		Duration maxAge = tokens.isPersistent() ? jwtProperties.getRefreshTokenTtl() : Duration.ofSeconds(-1);
		ResponseCookie cookie = refreshCookie(tokens.getRefreshToken(), maxAge);
		return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(ApiResponse.success(tokens.getBody()));
	}

	// HttpOnly: JS cannot read it (XSS). SameSite=Strict: never sent cross-site (CSRF). Path: only sent to auth endpoints.
	// Secure is fine in dev too: browsers treat http://localhost as a secure context.
	private static ResponseCookie refreshCookie(String value, Duration maxAge) {
		return ResponseCookie.from(REFRESH_COOKIE, value)
			.httpOnly(true)
			.secure(true)
			.sameSite("Strict")
			.path("/api/auth")
			.maxAge(maxAge)
			.build();
	}

}
