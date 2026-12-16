package com.library.service.auth.impl;

import static com.library.util.Hashes.sha256;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

import com.library.config.JwtProperties;
import com.library.dto.request.auth.ChangePasswordRequest;
import com.library.dto.request.auth.LoginRequest;
import com.library.dto.event.EmailMessage;
import com.library.dto.request.auth.RegisterRequest;
import com.library.dto.request.auth.ResetPasswordRequest;
import com.library.dto.response.auth.AuthTokens;
import com.library.dto.response.auth.LoginResponse;
import com.library.dto.response.user.UserResponse;
import com.library.entity.PasswordResetToken;
import com.library.entity.RefreshToken;
import com.library.entity.User;
import com.library.enums.Role;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.auth.PasswordResetTokenRepository;
import com.library.repository.user.UserRepository;
import com.library.security.JwtService;
import com.library.service.auth.AuthService;
import com.library.service.email.EmailService;
import com.library.service.auth.RefreshTokenService;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

	private static final Duration RESET_EMAIL_INTERVAL = Duration.ofMinutes(1);

	private final ModelMapper modelMapper;

	private final UserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final JwtProperties jwtProperties;
	private final RefreshTokenService refreshTokens;

	// hash of a random value nobody knows: compared against when the email is unknown
	private final String dummyHash;

	private final PasswordResetTokenRepository resetTokens;
	private final EmailService emailService;
	private final Duration resetTokenTtl;
	private final String frontendUrl;
	private final SecureRandom random = new SecureRandom();

	public AuthServiceImpl(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService,
			JwtProperties jwtProperties, RefreshTokenService refreshTokens, ModelMapper modelMapper,
			PasswordResetTokenRepository resetTokens, EmailService emailService,
			@Value("${app.password-reset.ttl}") Duration resetTokenTtl, @Value("${app.frontend-url}") String frontendUrl) {
		this.resetTokens = resetTokens;
		this.emailService = emailService;
		this.resetTokenTtl = resetTokenTtl;
		this.frontendUrl = frontendUrl;
		this.modelMapper = modelMapper;
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
		this.jwtProperties = jwtProperties;
		this.refreshTokens = refreshTokens;
		this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
	}

	@Transactional
	@Override
	public UserResponse register(RegisterRequest request) {
		// self-registration is always MEMBER; the role is never taken from the request
		User user = new User(request.getEmail(), passwordEncoder.encode(request.getPassword()), request.getFullName(), Role.MEMBER);
		user.setPhone(request.getPhone());
		try {
			User saved = users.saveAndFlush(user);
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
		String hash = user != null ? user.getPasswordHash() : dummyHash;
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

	/**
	 * Unknown, disabled and throttled emails get the same silent outcome as a sent link, so the endpoint cannot be used
	 * to find out which emails are registered. Asking again within a minute sends nothing (protects the inbox).
	 */
	@Transactional
	@Override
	public void requestPasswordReset(String email) {
		User user = users.findByEmail(email).filter(User::isEnabled).orElse(null);
		Instant now = Instant.now();
		if (user == null || resetTokens.existsByUserIdAndCreatedAtAfter(user.getId(), now.minus(RESET_EMAIL_INTERVAL))) {
			return;
		}
		// only the newest link works
		resetTokens.invalidateAll(user.getId(), now);
		byte[] bytes = new byte[32];
		random.nextBytes(bytes);
		String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
		resetTokens.save(new PasswordResetToken(user.getId(), sha256(raw), now.plus(resetTokenTtl), now));
		// queued after the commit (EmailService), through the same RabbitMQ queue as the loan reminders
		emailService.send(new EmailMessage(user.getEmail(), "Đặt lại mật khẩu", """
				Chào %s,

				Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu cho tài khoản thư viện của bạn.
				Mở link sau để đặt mật khẩu mới. Link dùng được một lần và hết hạn sau %d phút:

				%s/reset-password?token=%s

				Nếu bạn không yêu cầu, hãy bỏ qua email này: mật khẩu của bạn không thay đổi.

				Thư viện""".formatted(user.getFullName(), resetTokenTtl.toMinutes(), frontendUrl, raw)));
	}

	@Transactional
	@Override
	public void resetPassword(ResetPasswordRequest request) {
		Instant now = Instant.now();
		PasswordResetToken token = resetTokens.findByTokenHash(sha256(request.getToken()))
			.orElseThrow(() -> new BusinessException(ErrorCode.INVALID_RESET_TOKEN));
		// used, expired, or another request with the same link got here first
		if (resetTokens.use(token.getId(), now) == 0) {
			throw new BusinessException(ErrorCode.INVALID_RESET_TOKEN);
		}
		User user = users.findByIdForUpdate(token.getUserId())
			.filter(User::isEnabled)
			.orElseThrow(() -> new BusinessException(ErrorCode.INVALID_RESET_TOKEN));
		user.changePassword(passwordEncoder.encode(request.getNewPassword()));
		resetTokens.invalidateAll(user.getId(), now);
		// whoever knew the old password is signed out everywhere
		refreshTokens.revokeAll(user.getId());
	}

	private AuthTokens issueTokens(User user, boolean persistent) {
		LoginResponse body = new LoginResponse(jwtService.issueAccessToken(user), jwtProperties.getAccessTokenTtl().toSeconds(),
				modelMapper.map(user, UserResponse.class));
		return new AuthTokens(body, refreshTokens.issue(user, persistent), persistent);
	}

}
