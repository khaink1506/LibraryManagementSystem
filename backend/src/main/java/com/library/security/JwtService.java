package com.library.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import com.library.config.JwtProperties;
import com.library.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

/**
 * Issues and verifies access tokens. HS256 (shared secret): this backend both issues and verifies its own tokens, so no
 * public/private key pair is needed. Claims: sub = user id, role = Role name.
 */
@Service
public class JwtService {

	static final String ROLE_CLAIM = "role";

	// same tolerance the previous Nimbus decoder used, for small clock differences between servers
	private static final long CLOCK_SKEW_SECONDS = 60;

	private final SecretKey key;
	private final JwtProperties properties;

	public JwtService(JwtProperties properties) {
		byte[] secret = properties.getSecret() == null ? new byte[0] : properties.getSecret().getBytes(StandardCharsets.UTF_8);
		// HS256 needs at least 256 bits; fail at startup rather than sign tokens with a guessable key
		if (secret.length < 32) {
			throw new IllegalStateException("JWT_SECRET must be at least 32 bytes");
		}
		this.key = Keys.hmacShaKeyFor(secret);
		this.properties = properties;
	}

	public String issueAccessToken(User user) {
		Instant now = Instant.now();
		return Jwts.builder()
			.subject(user.getId().toString())
			.issuedAt(Date.from(now))
			.expiration(Date.from(now.plus(properties.getAccessTokenTtl())))
			.claim(ROLE_CLAIM, user.getRole().name())
			// explicit: with a key of 64+ bytes jjwt would otherwise pick HS512
			.signWith(key, Jwts.SIG.HS256)
			.compact();
	}

	/** @throws JwtException when the token is malformed, forged or expired */
	public Claims verify(String token) {
		return Jwts.parser().verifyWith(key).clockSkewSeconds(CLOCK_SKEW_SECONDS).build().parseSignedClaims(token).getPayload();
	}

}
