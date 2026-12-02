package com.library.review;

import com.library.common.PageResponse;
import com.library.review.dto.HelpfulVote;
import com.library.review.dto.MyReviewStatus;
import com.library.review.dto.RatingSummary;
import com.library.review.dto.ReportRequest;
import com.library.review.dto.ReviewRequest;
import com.library.review.dto.ReviewResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

	// public; jwt is null for visitors, and set when a signed-in reader sends their token (for votedByMe)
	@GetMapping("/api/books/{bookId}/reviews")
	PageResponse<ReviewResponse> forBook(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return reviewService.forBook(bookId, jwt == null ? null : userId(jwt), pageable);
	}

	@GetMapping("/api/books/{bookId}/reviews/summary")
	RatingSummary summary(@PathVariable Long bookId) {
		return reviewService.ratingSummary(bookId);
	}

	@PutMapping("/api/me/reviews/{id}/helpful")
	HelpfulVote markHelpful(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		return reviewService.vote(userId(jwt), id, true);
	}

	@DeleteMapping("/api/me/reviews/{id}/helpful")
	HelpfulVote unmarkHelpful(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		return reviewService.vote(userId(jwt), id, false);
	}

	// flag another reader's review for the admin; a repeat by the same reader changes nothing
	@PostMapping("/api/me/reviews/{id}/report")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void report(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ReportRequest request) {
		reviewService.report(userId(jwt), id, request.reason());
	}

	@GetMapping("/api/me/reviews/book/{bookId}")
	MyReviewStatus myStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId) {
		return reviewService.myStatus(userId(jwt), bookId);
	}

	@PostMapping("/api/books/{bookId}/reviews")
	@ResponseStatus(HttpStatus.CREATED)
	ReviewResponse create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId, @Valid @RequestBody ReviewRequest request) {
		return reviewService.create(userId(jwt), bookId, request);
	}

	@PutMapping("/api/me/reviews/{id}")
	ReviewResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ReviewRequest request) {
		return reviewService.update(userId(jwt), id, request);
	}

	@DeleteMapping("/api/me/reviews/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		reviewService.delete(userId(jwt), id);
	}

	private static Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}

}
