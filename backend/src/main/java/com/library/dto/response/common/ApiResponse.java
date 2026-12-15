package com.library.dto.response.common;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * The one JSON shape of every API response (file downloads and images excepted).
 *
 * Success: {@code {"success": true, "data": ...}}. Error: {@code {"success": false, "code": "BOOK_NOT_FOUND",
 * "message": "...", "errors": [{"field": ..., "message": ...}]}}; errors only for validation failures. The HTTP status
 * code still carries the outcome (201, 400, 401, 404, ...).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {

	private boolean success;
	private T data;
	private String code;
	private String message;
	private List<FieldViolation> errors;

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class FieldViolation {

		private String field;
		private String message;
	}

	public static <T> ApiResponse<T> ok(T data) {
		return new ApiResponse<>(true, data, null, null, null);
	}

	/** For actions that return nothing. */
	public static ApiResponse<Void> ok() {
		return new ApiResponse<>(true, null, null, null, null);
	}

	public static ApiResponse<Void> error(String code, String message) {
		return new ApiResponse<>(false, null, code, message, null);
	}

	public static ApiResponse<Void> error(String code, String message, List<FieldViolation> errors) {
		return new ApiResponse<>(false, null, code, message, errors);
	}

}
