package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** A review with its open reports, oldest first. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminReviewDetail {

	private AdminReviewRow review;
	private List<Report> reports;

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Report {

		private String reporter;
		private String reason;
		private Instant createdAt;
	}

}
