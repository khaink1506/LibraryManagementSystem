package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * @param votedByMe the signed-in viewer marked this review helpful (always false for visitors)
 * @param reportedByMe the signed-in viewer reported this review (always false for visitors)
 * @param hidden hidden by an admin; only ever true on the author's own review (others never see hidden ones)
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReviewResponse {

	private Long id;
	private Long userId;
	private String userName;
	private Long bookId;
	private int rating;
	private String comment;
	private int helpfulCount;
	private boolean votedByMe;
	private boolean reportedByMe;
	private boolean hidden;
	private Instant createdAt;
	private Instant updatedAt;
}
