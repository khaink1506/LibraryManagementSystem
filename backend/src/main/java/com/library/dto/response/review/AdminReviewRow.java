package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * One review in the admin moderation list.
 *
 * @param verifiedReader the author has a returned loan of this book (always true for reviews written under the
 *     review-after-return rule; computed from loans, not assumed)
 * @param hiddenBy name of the admin who hid it, null while visible
 * @param reportCount reports from readers not yet dismissed
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminReviewRow {

	private Long id;
	private Long bookId;
	private String bookTitle;
	private String bookCoverUrl;
	private Long userId;
	private String memberName;
	private String memberEmail;
	private String memberAvatarUrl;
	private int rating;
	private String comment;
	private int helpfulCount;
	private boolean verifiedReader;
	private boolean hidden;
	private String hideReason;
	private Instant hiddenAt;
	private String hiddenBy;
	private long reportCount;
	private Instant createdAt;
	private Instant updatedAt;
}
