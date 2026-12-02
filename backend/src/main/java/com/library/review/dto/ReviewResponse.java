package com.library.review.dto;

import java.time.Instant;

/**
 * @param votedByMe the signed-in viewer marked this review helpful (always false for visitors)
 * @param reportedByMe the signed-in viewer reported this review (always false for visitors)
 * @param hidden hidden by an admin; only ever true on the author's own review (others never see hidden ones)
 */
public record ReviewResponse(Long id, Long userId, String userName, Long bookId, int rating, String comment,
		int helpfulCount, boolean votedByMe, boolean reportedByMe, boolean hidden, Instant createdAt, Instant updatedAt) {
}
