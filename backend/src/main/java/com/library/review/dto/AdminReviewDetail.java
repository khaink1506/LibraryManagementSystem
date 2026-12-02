package com.library.review.dto;

import java.time.Instant;
import java.util.List;

/** A review with its open reports, oldest first. */
public record AdminReviewDetail(AdminReviewRow review, List<Report> reports) {

	public record Report(String reporter, String reason, Instant createdAt) {
	}

}
