package com.library.review;

import java.io.Serializable;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * A reader's report on another reader's review. Rows are written by ReviewRepository.addReport (INSERT IGNORE: one
 * per reader per review) and deleted when the admin dismisses them; this entity exists so the admin list can filter
 * "reported" reviews with a criteria subquery.
 */
@Entity
@Table(name = "review_reports")
public class ReviewReport {

	@Embeddable
	public record Key(@Column(name = "review_id") Long reviewId, @Column(name = "user_id") Long userId) implements Serializable {
	}

	@EmbeddedId
	private Key id;

	@Column(nullable = false, length = 300)
	private String reason;

	@Column(nullable = false)
	private Instant createdAt;

	protected ReviewReport() {
		// required by JPA
	}

	public Key getId() {
		return id;
	}

	public String getReason() {
		return reason;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
