package com.library.review.dto;

import java.time.Instant;

/**
 * One review in the admin moderation list.
 *
 * @param verifiedReader the author has a returned loan of this book (always true for reviews written under the
 *     review-after-return rule; computed from loans, not assumed)
 * @param hiddenBy name of the admin who hid it, null while visible
 * @param reportCount reports from readers not yet dismissed
 */
public record AdminReviewRow(Long id, Long bookId, String bookTitle, String bookCoverUrl, Long userId, String memberName,
		String memberEmail, String memberAvatarUrl, int rating, String comment, int helpfulCount, boolean verifiedReader,
		boolean hidden, String hideReason, Instant hiddenAt, String hiddenBy, long reportCount, Instant createdAt,
		Instant updatedAt) {
}
