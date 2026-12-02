package com.library.review.dto;

import jakarta.validation.constraints.Size;

/** @param reason optional note for other admins (the author is not told) */
public record HideReviewRequest(@Size(max = 500, message = "Lý do tối đa 500 ký tự") String reason) {

	public HideReviewRequest {
		reason = reason == null || reason.isBlank() ? null : reason.strip();
	}

}
