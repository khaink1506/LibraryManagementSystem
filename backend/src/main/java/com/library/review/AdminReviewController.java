package com.library.review;

import com.library.common.PageResponse;
import com.library.review.dto.AdminReviewDetail;
import com.library.review.dto.AdminReviewRow;
import com.library.review.dto.HideReviewRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// review moderation, ADMIN only (SecurityConfig /api/admin/**); @Min/@Max on params use Spring 6.1+ built-in method validation (400)
@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {

	private final AdminReviewService reviewService;

	public AdminReviewController(AdminReviewService reviewService) {
		this.reviewService = reviewService;
	}

	// status: PUBLISHED | HIDDEN | REPORTED (omit for all); rating 1..5; q: book title or author name / email
	@GetMapping
	PageResponse<AdminReviewRow> list(@RequestParam(required = false) AdminReviewService.Status status,
			@RequestParam(required = false) @Min(1) @Max(5) Integer rating, @RequestParam(required = false) String q,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return reviewService.list(status, rating, q, pageable);
	}

	@GetMapping("/{id}")
	AdminReviewDetail detail(@PathVariable Long id) {
		return reviewService.detail(id);
	}

	@PostMapping("/{id}/hide")
	AdminReviewDetail hide(@PathVariable Long id, @Valid @RequestBody HideReviewRequest request, @AuthenticationPrincipal Jwt jwt) {
		return reviewService.hide(id, Long.valueOf(jwt.getSubject()), request.reason());
	}

	@PostMapping("/{id}/unhide")
	AdminReviewDetail unhide(@PathVariable Long id) {
		return reviewService.unhide(id);
	}

	// "Đã xem xét": keep the review, clear its reports
	@PostMapping("/{id}/dismiss-reports")
	AdminReviewDetail dismissReports(@PathVariable Long id) {
		return reviewService.dismissReports(id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void delete(@PathVariable Long id) {
		reviewService.delete(id);
	}

}
