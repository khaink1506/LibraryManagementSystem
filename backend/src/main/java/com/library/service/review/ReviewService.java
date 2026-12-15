package com.library.service.review;

import com.library.dto.request.review.ReviewRequest;
import com.library.dto.response.review.HelpfulVote;
import com.library.dto.response.review.MyReviewStatus;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.review.RatingSummary;
import com.library.dto.response.review.ReviewResponse;
import org.springframework.data.domain.Pageable;

public interface ReviewService {

	PageResponse<ReviewResponse> forBook(Long bookId, Long viewerId, Pageable pageable);

	void report(Long userId, Long reviewId, String reason);

	RatingSummary ratingSummary(Long bookId);

	MyReviewStatus myStatus(Long userId, Long bookId);

	HelpfulVote vote(Long userId, Long reviewId, boolean helpful);

	ReviewResponse create(Long userId, Long bookId, ReviewRequest request);

	ReviewResponse update(Long userId, Long reviewId, ReviewRequest request);

	void delete(Long userId, Long reviewId);

}
