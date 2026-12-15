package com.library.entity;

import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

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
	@Getter
	@EqualsAndHashCode
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Key implements Serializable {

		@Column(name = "review_id")
		private Long reviewId;

		@Column(name = "user_id")
		private Long userId;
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
