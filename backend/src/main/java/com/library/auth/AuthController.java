package com.library.auth;

import java.time.Duration;

import com.library.auth.dto.ChangePasswordRequest;
import com.library.auth.dto.LoginRequest;
import com.library.auth.dto.LoginResponse;
import com.library.auth.dto.RegisterRequest;
import com.library.common.security.JwtProperties;
import com.library.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	UserResponse register(@Valid @RequestBody RegisterRequest request) {
		return authService.register(request);
	}

	@PostMapping("/login")
	ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
		return withRefreshCookie(authService.login(request));
	}

	@PostMapping("/refresh")
	ResponseEntity<LoginResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		return withRefreshCookie(authService.refresh(refreshToken));
	}

	// signed in only (SecurityConfig); under /api/auth so the refresh cookie is sent and can be replaced
	@PostMapping("/change-password")
	ResponseEntity<LoginResponse> changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest request,
			@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		return withRefreshCookie(authService.changePassword(Long.valueOf(jwt.getSubject()), request, refreshToken));
	}

	@PostMapping("/logout")
	ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
		authService.logout(refreshToken);
		return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, refreshCookie("", Duration.ZERO).toString()).build();
	}

	private ResponseEntity<LoginResponse> withRefreshCookie(AuthTokens tokens) {
		// a negative max-age leaves Max-Age out: the browser drops the cookie when it closes
		Duration maxAge = tokens.persistent() ? jwtProperties.refreshTokenTtl() : Duration.ofSeconds(-1);
		ResponseCookie cookie = refreshCookie(tokens.refreshToken(), maxAge);
		return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(tokens.body());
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
