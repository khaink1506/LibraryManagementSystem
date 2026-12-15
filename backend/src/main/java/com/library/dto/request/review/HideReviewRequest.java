package com.library.dto.request.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.Size;

/** @param reason optional note for other admins (the author is not told) */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HideReviewRequest {

	@Size(max = 500, message = "Lý do tối đa 500 ký tự")
	private String reason;

	public void setReason(String reason) {
		reason = reason == null || reason.isBlank() ? null : reason.strip();
		this.reason = reason;
	}

}
