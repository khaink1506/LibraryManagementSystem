package com.library.controller.review;

import com.library.dto.request.review.ReportRequest;
import com.library.dto.request.review.ReviewRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.review.HelpfulVote;
import com.library.dto.response.review.MyReviewStatus;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.review.RatingSummary;
import com.library.dto.response.review.ReviewResponse;
import com.library.service.review.ReviewService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// GET /api/books/** is public (SecurityConfig); everything else here needs a signed-in user
@RestController
public class ReviewController {

	private final ReviewService reviewService;

	public ReviewController(ReviewService reviewService) {
		this.reviewService = reviewService;
	}

	// public; userId is null for visitors (anonymous principal), and set when a signed-in reader sends their token (for votedByMe)
	@GetMapping("/api/books/{bookId}/reviews")
	ApiResponse<PageResponse<ReviewResponse>> forBook(@AuthenticationPrincipal Long userId, @PathVariable Long bookId,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(reviewService.forBook(bookId, userId, pageable));
	}

	@GetMapping("/api/books/{bookId}/reviews/summary")
	ApiResponse<RatingSummary> summary(@PathVariable Long bookId) {
		return ApiResponse.ok(reviewService.ratingSummary(bookId));
	}

	@PutMapping("/api/me/reviews/{id}/helpful")
	ApiResponse<HelpfulVote> markHelpful(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
		return ApiResponse.ok(reviewService.vote(userId, id, true));
	}

	@DeleteMapping("/api/me/reviews/{id}/helpful")
	ApiResponse<HelpfulVote> unmarkHelpful(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
		return ApiResponse.ok(reviewService.vote(userId, id, false));
	}

	// flag another reader's review for the admin; a repeat by the same reader changes nothing
	@PostMapping("/api/me/reviews/{id}/report")
	ApiResponse<Void> report(@AuthenticationPrincipal Long userId, @PathVariable Long id, @Valid @RequestBody ReportRequest request) {
		reviewService.report(userId, id, request.getReason());
		return ApiResponse.ok();
	}

	@GetMapping("/api/me/reviews/book/{bookId}")
	ApiResponse<MyReviewStatus> myStatus(@AuthenticationPrincipal Long userId, @PathVariable Long bookId) {
		return ApiResponse.ok(reviewService.myStatus(userId, bookId));
	}

	@PostMapping("/api/books/{bookId}/reviews")
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<ReviewResponse> create(@AuthenticationPrincipal Long userId, @PathVariable Long bookId, @Valid @RequestBody ReviewRequest request) {
		return ApiResponse.ok(reviewService.create(userId, bookId, request));
	}

	@PutMapping("/api/me/reviews/{id}")
	ApiResponse<ReviewResponse> update(@AuthenticationPrincipal Long userId, @PathVariable Long id, @Valid @RequestBody ReviewRequest request) {
		return ApiResponse.ok(reviewService.update(userId, id, request));
	}

	@DeleteMapping("/api/me/reviews/{id}")
	ApiResponse<Void> delete(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
		reviewService.delete(userId, id);
		return ApiResponse.ok();
	}

}
