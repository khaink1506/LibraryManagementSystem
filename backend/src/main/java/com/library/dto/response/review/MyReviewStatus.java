package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * For the book page: whether the signed-in reader may write a review, and their review if they already wrote one.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MyReviewStatus {

	private boolean canReview;
	private ReviewResponse review;
}
