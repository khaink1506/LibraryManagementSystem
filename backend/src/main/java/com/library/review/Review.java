package com.library.review;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "reviews")
public class Review {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long bookId;

	@Column(nullable = false, columnDefinition = "tinyint")
	private int rating;

	@Column(length = 2000)
	private String comment;

	// written only by the vote queries in ReviewRepository, never by JPA
	@Column(nullable = false, insertable = false, updatable = false)
	private int helpfulCount;

	// moderation: hidden reviews are left out of the book page and its rating; editing never unhides one
	@Column(nullable = false)
	private boolean hidden;

	private Instant hiddenAt;

	private Long hiddenBy;

	@Column(length = 500)
	private String hideReason;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected Review() {
		// required by JPA
	}

	public Review(Long userId, Long bookId, int rating, String comment) {
		this.userId = userId;
		this.bookId = bookId;
		edit(rating, comment);
	}

	public void edit(int rating, String comment) {
		this.rating = rating;
		this.comment = comment;
	}

	public void hide(Long adminId, String reason, Instant now) {
		this.hidden = true;
		this.hiddenBy = adminId;
		this.hideReason = reason;
		this.hiddenAt = now;
	}

	public void unhide() {
		this.hidden = false;
		this.hiddenBy = null;
		this.hideReason = null;
		this.hiddenAt = null;
	}

	public boolean isHidden() {
		return hidden;
	}

	public Instant getHiddenAt() {
		return hiddenAt;
	}

	public Long getHiddenBy() {
		return hiddenBy;
	}

	public String getHideReason() {
		return hideReason;
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public Long getBookId() {
		return bookId;
	}

	public int getRating() {
		return rating;
	}

	public String getComment() {
		return comment;
	}

	public int getHelpfulCount() {
		return helpfulCount;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
