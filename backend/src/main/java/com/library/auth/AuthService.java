package com.library.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;

import com.library.auth.dto.ChangePasswordRequest;
import com.library.auth.dto.LoginRequest;
import com.library.auth.dto.LoginResponse;
import com.library.auth.dto.RegisterRequest;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.common.security.JwtProperties;
import com.library.membership.MembershipService;
import com.library.user.Role;
import com.library.user.User;
import com.library.user.UserMapper;
import com.library.user.UserRepository;
import com.library.user.dto.UserResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

	private final UserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final JwtEncoder jwtEncoder;
	private final JwtProperties jwtProperties;
	private final RefreshTokenService refreshTokens;
	private final MembershipService membershipService;

	// hash of a random value nobody knows: compared against when the email is unknown or has no password
	private final String dummyHash;

	public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
			JwtProperties jwtProperties, RefreshTokenService refreshTokens, MembershipService membershipService) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.jwtEncoder = jwtEncoder;
		this.jwtProperties = jwtProperties;
		this.refreshTokens = refreshTokens;
		this.membershipService = membershipService;
		this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
	}

	// one transaction: the account and its FREE subscription are created together or not at all
	@Transactional
	public UserResponse register(RegisterRequest request) {
		// self-registration is always MEMBER; the role is never taken from the request
		User user = new User(request.email(), passwordEncoder.encode(request.password()), request.fullName(), Role.MEMBER);
		user.setPhone(request.phone());
		try {
			User saved = users.saveAndFlush(user);
			membershipService.assignDefaultPlan(saved.getId());
			return UserMapper.toResponse(saved);
		}
		catch (DataIntegrityViolationException ex) {
			// the UNIQUE(email) constraint is the source of truth, so two concurrent sign-ups cannot both succeed
			throw new BusinessException(ErrorCode.EMAIL_ALREADY_REGISTERED);
		}
	}

	@Transactional
	public AuthTokens login(LoginRequest request) {
		// longer input can never match a stored BCrypt hash, and BCrypt would throw on it
		if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
		}
		User user = users.findByEmail(request.email()).orElse(null);
		// always run BCrypt, even for unknown emails, so response time does not reveal which emails exist
		String hash = user != null && user.getPasswordHash() != null ? user.getPasswordHash() : dummyHash;
		boolean passwordMatches = passwordEncoder.matches(request.password(), hash);
		// one error for every failure reason: callers cannot probe which emails are registered or disabled
		if (user == null || !passwordMatches || !user.isEnabled()) {
			throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
		}
		return issueTokens(user, request.rememberMe());
	}

	// noRollbackFor: when token reuse is detected, the "revoke all sessions" update must be kept even though we return 401
	@Transactional(noRollbackFor = BusinessException.class)
	public AuthTokens refresh(String rawRefreshToken) {
		RefreshToken old = refreshTokens.consume(rawRefreshToken);
		// the new token keeps the old one's "remember me" choice
		return issueTokens(old.getUser(), old.isPersistent());
	}

	/**
	 * Checks the current password, stores the new one and signs out every other session: all refresh tokens are
	 * revoked and this browser gets fresh tokens (keeping its "remember me" choice).
	 */
	@Transactional
	public AuthTokens changePassword(Long userId, ChangePasswordRequest request, String rawRefreshToken) {
		User user = users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (user.getPasswordHash() == null) {
			throw new BusinessException(ErrorCode.NO_PASSWORD_SET);
		}
		// longer input can never match a BCrypt hash, and BCrypt would throw on it
		boolean tooLong = request.currentPassword().getBytes(StandardCharsets.UTF_8).length > 72;
		if (tooLong || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
			throw new BusinessException(ErrorCode.WRONG_CURRENT_PASSWORD);
		}
		boolean persistent = refreshTokens.isPersistent(rawRefreshToken);
		user.changePassword(passwordEncoder.encode(request.newPassword()));
		refreshTokens.revokeAll(userId);
		return issueTokens(user, persistent);
	}

	@Transactional
	public void logout(String rawRefreshToken) {
		refreshTokens.revoke(rawRefreshToken);
	}

	private AuthTokens issueTokens(User user, boolean persistent) {
		LoginResponse body = new LoginResponse(issueAccessToken(user), jwtProperties.accessTokenTtl().toSeconds(),
				UserMapper.toResponse(user));
		return new AuthTokens(body, refreshTokens.issue(user, persistent), persistent);
	}

	private String issueAccessToken(User user) {
		Instant now = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
			.subject(user.getId().toString())
			.issuedAt(now)
			.expiresAt(now.plus(jwtProperties.accessTokenTtl()))
			.claim("role", user.getRole().name())
			.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

}
