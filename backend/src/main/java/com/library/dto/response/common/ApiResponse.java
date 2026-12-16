package com.library.dto.response.common;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;

/**
 * The one JSON shape of every API response (file downloads and images excepted).
 *
 * Success: {@code {"success": true, "data": ..., "timestamp": ...}}, plus "message" when the action has one to show.
 * Error: {@code {"success": false, "code": "BOOK_NOT_FOUND", "message": "...", "errors": [{"field": ..., "message": ...}],
 * "timestamp": ...}}; errors only for validation failures. The HTTP status code still carries the outcome (201, 400,
 * 401, 404, ...). Null fields are left out.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
// Jackson 3 sorts keys alphabetically by default; keep the envelope readable
@JsonPropertyOrder({ "success", "code", "message", "data", "errors", "timestamp" })
@Getter
@Setter
@NoArgsConstructor
public class ApiResponse<T> {

	private boolean success;
	// an ErrorCode name (or the HTTP status name for Spring's own errors); the frontend branches on it
	private String code;
	private String message;
	private T data;
	private List<FieldViolation> errors;
	private Instant timestamp = Instant.now();

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class FieldViolation {

		private String field;
		private String message;
	}

	private ApiResponse(boolean success, String code, String message, T data, List<FieldViolation> errors) {
		this.success = success;
		this.code = code;
		this.message = message;
		this.data = data;
		this.errors = errors;
	}

	public static <T> ApiResponse<T> success(T data) {
		return new ApiResponse<>(true, null, null, data, null);
	}

	public static <T> ApiResponse<T> success(T data, String message) {
		return new ApiResponse<>(true, null, message, data, null);
	}

	/** For actions that return nothing. */
	public static ApiResponse<Void> success() {
		return new ApiResponse<>(true, null, null, null, null);
	}

	public static ApiResponse<Void> error(String message, List<FieldViolation> errors) {
		return new ApiResponse<>(false, null, message, null, errors);
	}

	public static ApiResponse<Void> error(String code, String message) {
		return new ApiResponse<>(false, code, message, null, null);
	}

	public static ApiResponse<Void> error(String code, String message, List<FieldViolation> errors) {
		return new ApiResponse<>(false, code, message, null, errors);
	}

}
