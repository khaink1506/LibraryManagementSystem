package com.library.service.auth.impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import com.library.config.JwtProperties;
import com.library.entity.RefreshToken;
import com.library.entity.User;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.auth.RefreshTokenRepository;
import com.library.service.auth.RefreshTokenService;
import org.springframework.stereotype.Service;

/**
 * Opaque, single-use refresh tokens. Must be called inside the caller's transaction.
 */
@Service
public class RefreshTokenServiceImpl implements RefreshTokenService {

	private final SecureRandom random = new SecureRandom();
	private final RefreshTokenRepository tokens;
	private final JwtProperties properties;

	public RefreshTokenServiceImpl(RefreshTokenRepository tokens, JwtProperties properties) {
		this.tokens = tokens;
		this.properties = properties;
	}

	/** @return the raw token for the cookie; only its hash is stored */
	@Override
	public String issue(User user, boolean persistent) {
		byte[] bytes = new byte[32];
		random.nextBytes(bytes);
		String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
		tokens.save(new RefreshToken(user, sha256(raw), Instant.now().plus(properties.getRefreshTokenTtl()), persistent));
		return raw;
	}

	/** Validates and revokes the token (single use) and returns it, so the caller can read its owner and cookie kind. */
	@Override
	public RefreshToken consume(String raw) {
		Instant now = Instant.now();
		RefreshToken token = raw == null ? null : tokens.findByTokenHash(sha256(raw)).orElse(null);
		if (token == null) {
			throw invalid();
		}
		if (tokens.revoke(token.getId(), now) == 0) {
			// an already-used token came back: it may have been stolen, so end every session of this user
			tokens.revokeAllForUser(token.getUser().getId(), now);
			throw invalid();
		}
		User user = token.getUser();
		if (token.isExpiredAt(now) || !user.isEnabled()) {
			throw invalid();
		}
		return token;
	}

	/** Ends every session of the user (e.g. after a password change). */
	@Override
	public void revokeAll(Long userId) {
		tokens.revokeAllForUser(userId, Instant.now());
	}

	/** Whether the session behind this cookie chose "remember me"; true when unknown. */
	@Override
	public boolean isPersistent(String raw) {
		return raw == null || tokens.findByTokenHash(sha256(raw)).map(RefreshToken::isPersistent).orElse(true);
	}

	@Override
	public void revoke(String raw) {
		if (raw != null) {
			tokens.findByTokenHash(sha256(raw)).ifPresent(token -> tokens.revoke(token.getId(), Instant.now()));
		}
	}

	private static BusinessException invalid() {
		return new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
	}

	private static String sha256(String value) {
		try {
			return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
		}
		catch (NoSuchAlgorithmException ex) {
			throw new IllegalStateException("SHA-256 is required by every JVM", ex);
		}
	}

}
