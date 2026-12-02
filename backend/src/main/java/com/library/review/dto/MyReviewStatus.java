package com.library.review.dto;

/**
 * For the book page: whether the signed-in reader may write a review, and their review if they already wrote one.
 */
public record MyReviewStatus(boolean canReview, ReviewResponse review) {
}
