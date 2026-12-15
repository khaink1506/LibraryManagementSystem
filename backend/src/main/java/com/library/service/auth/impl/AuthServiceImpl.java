package com.library.service.auth.impl;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import com.library.config.JwtProperties;
import com.library.dto.request.auth.ChangePasswordRequest;
import com.library.dto.request.auth.LoginRequest;
import com.library.dto.request.auth.RegisterRequest;
import com.library.dto.response.auth.AuthTokens;
import com.library.dto.response.auth.LoginResponse;
import com.library.dto.response.user.UserResponse;
import com.library.entity.RefreshToken;
import com.library.entity.User;
import com.library.enums.Role;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.user.UserRepository;
import com.library.security.JwtService;
import com.library.service.auth.AuthService;
import com.library.service.membership.MembershipService;
import com.library.service.auth.RefreshTokenService;
import org.modelmapper.ModelMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

	private final ModelMapper modelMapper;

	private final UserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final JwtProperties jwtProperties;
	private final RefreshTokenService refreshTokens;
	private final MembershipService membershipService;

	// hash of a random value nobody knows: compared against when the email is unknown or has no password
	private final String dummyHash;

	public AuthServiceImpl(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService,
			JwtProperties jwtProperties, RefreshTokenService refreshTokens, MembershipService membershipService, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
		this.jwtProperties = jwtProperties;
		this.refreshTokens = refreshTokens;
		this.membershipService = membershipService;
		this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
	}

	// one transaction: the account and its FREE subscription are created together or not at all
	@Transactional
	@Override
	public UserResponse register(RegisterRequest request) {
		// self-registration is always MEMBER; the role is never taken from the request
		User user = new User(request.getEmail(), passwordEncoder.encode(request.getPassword()), request.getFullName(), Role.MEMBER);
		user.setPhone(request.getPhone());
		try {
			User saved = users.saveAndFlush(user);
			membershipService.assignDefaultPlan(saved.getId());
			return modelMapper.map(saved, UserResponse.class);
		}
		catch (DataIntegrityViolationException ex) {
			// the UNIQUE(email) constraint is the source of truth, so two concurrent sign-ups cannot both succeed
			throw new BusinessException(ErrorCode.EMAIL_ALREADY_REGISTERED);
		}
	}

	@Transactional
	@Override
	public AuthTokens login(LoginRequest request) {
		// longer input can never match a stored BCrypt hash, and BCrypt would throw on it
		if (request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
		}
		User user = users.findByEmail(request.getEmail()).orElse(null);
		// always run BCrypt, even for unknown emails, so response time does not reveal which emails exist
		String hash = user != null && user.getPasswordHash() != null ? user.getPasswordHash() : dummyHash;
		boolean passwordMatches = passwordEncoder.matches(request.getPassword(), hash);
		// one error for every failure reason: callers cannot probe which emails are registered or disabled
		if (user == null || !passwordMatches || !user.isEnabled()) {
			throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
		}
		return issueTokens(user, request.getRememberMe());
	}

	// noRollbackFor: when token reuse is detected, the "revoke all sessions" update must be kept even though we return 401
	@Transactional(noRollbackFor = BusinessException.class)
	@Override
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
	@Override
	public AuthTokens changePassword(Long userId, ChangePasswordRequest request, String rawRefreshToken) {
		User user = users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (user.getPasswordHash() == null) {
			throw new BusinessException(ErrorCode.NO_PASSWORD_SET);
		}
		// longer input can never match a BCrypt hash, and BCrypt would throw on it
		boolean tooLong = request.getCurrentPassword().getBytes(StandardCharsets.UTF_8).length > 72;
		if (tooLong || !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
			throw new BusinessException(ErrorCode.WRONG_CURRENT_PASSWORD);
		}
		boolean persistent = refreshTokens.isPersistent(rawRefreshToken);
		user.changePassword(passwordEncoder.encode(request.getNewPassword()));
		refreshTokens.revokeAll(userId);
		return issueTokens(user, persistent);
	}

	@Transactional
	@Override
	public void logout(String rawRefreshToken) {
		refreshTokens.revoke(rawRefreshToken);
	}

	private AuthTokens issueTokens(User user, boolean persistent) {
		LoginResponse body = new LoginResponse(jwtService.issueAccessToken(user), jwtProperties.getAccessTokenTtl().toSeconds(),
				modelMapper.map(user, UserResponse.class));
		return new AuthTokens(body, refreshTokens.issue(user, persistent), persistent);
	}

}
