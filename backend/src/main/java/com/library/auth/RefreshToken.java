package com.library.auth;

import java.time.Instant;

import com.library.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id")
	private User user;

	// SHA-256 hex of the raw token; the raw value only exists in the user's cookie
	@Column(nullable = false, length = 64)
	private String tokenHash;

	@Column(nullable = false)
	private Instant expiresAt;

	// false: the cookie must stay a browser-session cookie when this token is rotated
	@Column(nullable = false)
	private boolean persistent;

	private Instant revokedAt;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected RefreshToken() {
		// required by JPA
	}

	public RefreshToken(User user, String tokenHash, Instant expiresAt, boolean persistent) {
		this.user = user;
		this.tokenHash = tokenHash;
		this.expiresAt = expiresAt;
		this.persistent = persistent;
	}

	public boolean isPersistent() {
		return persistent;
	}

	public Long getId() {
		return id;
	}

	public User getUser() {
		return user;
	}

	public boolean isExpiredAt(Instant now) {
		return !expiresAt.isAfter(now);
	}

}
