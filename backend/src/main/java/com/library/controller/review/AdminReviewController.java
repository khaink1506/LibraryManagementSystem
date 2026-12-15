package com.library.controller.review;

import com.library.dto.request.review.HideReviewRequest;
import com.library.dto.response.review.AdminReviewDetail;
import com.library.dto.response.review.AdminReviewRow;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.enums.ReviewStatus;
import com.library.service.review.AdminReviewService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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
	ApiResponse<PageResponse<AdminReviewRow>> list(@RequestParam(required = false) ReviewStatus status,
			@RequestParam(required = false) @Min(1) @Max(5) Integer rating, @RequestParam(required = false) String q,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(reviewService.list(status, rating, q, pageable));
	}

	@GetMapping("/{id}")
	ApiResponse<AdminReviewDetail> detail(@PathVariable Long id) {
		return ApiResponse.ok(reviewService.detail(id));
	}

	@PostMapping("/{id}/hide")
	ApiResponse<AdminReviewDetail> hide(@PathVariable Long id, @Valid @RequestBody HideReviewRequest request, @AuthenticationPrincipal Long adminId) {
		return ApiResponse.ok(reviewService.hide(id, adminId, request.getReason()));
	}

	@PostMapping("/{id}/unhide")
	ApiResponse<AdminReviewDetail> unhide(@PathVariable Long id) {
		return ApiResponse.ok(reviewService.unhide(id));
	}

	// "Đã xem xét": keep the review, clear its reports
	@PostMapping("/{id}/dismiss-reports")
	ApiResponse<AdminReviewDetail> dismissReports(@PathVariable Long id) {
		return ApiResponse.ok(reviewService.dismissReports(id));
	}

	@DeleteMapping("/{id}")
	ApiResponse<Void> delete(@PathVariable Long id) {
		reviewService.delete(id);
		return ApiResponse.ok();
	}

}
