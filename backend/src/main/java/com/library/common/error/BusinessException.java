package com.library.common.error;

/**
 * Thrown by services when a business rule is violated; mapped to an HTTP response by {@link GlobalExceptionHandler}.
 */
public class BusinessException extends RuntimeException {

	private final ErrorCode code;

	public BusinessException(ErrorCode code) {
		this(code, code.getMessage());
	}

	public BusinessException(ErrorCode code, String detail) {
		super(detail);
		this.code = code;
	}

	public ErrorCode getCode() {
		return code;
	}

}
