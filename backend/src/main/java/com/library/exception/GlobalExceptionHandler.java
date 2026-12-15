package com.library.exception;

import java.util.List;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.ApiResponse.FieldViolation;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns every exception into an {@link ApiResponse} error with a machine-readable "code" (an {@link ErrorCode} name,
 * or the HTTP status name for Spring's own errors). Extending ResponseEntityExceptionHandler covers Spring MVC's own
 * errors (404, 405, malformed JSON, ...).
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	@ExceptionHandler(BusinessException.class)
	ResponseEntity<ApiResponse<Void>> handleBusiness(BusinessException ex) {
		return error(ex.getCode(), ex.getMessage());
	}

	// must be declared so they are not swallowed by the catch-all below (403 would become 500)
	@ExceptionHandler(AuthenticationException.class)
	ResponseEntity<ApiResponse<Void>> handleUnauthenticated(AuthenticationException ex) {
		return error(ErrorCode.UNAUTHENTICATED, ErrorCode.UNAUTHENTICATED.getMessage());
	}

	@ExceptionHandler(AccessDeniedException.class)
	ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex) {
		return error(ErrorCode.ACCESS_DENIED, ErrorCode.ACCESS_DENIED.getMessage());
	}

	// e.g. ?sort=unknownField from the client: a bad request, not a server error
	@ExceptionHandler(PropertyReferenceException.class)
	ResponseEntity<ApiResponse<Void>> handleBadProperty(PropertyReferenceException ex) {
		return error(ErrorCode.INVALID_QUERY, ErrorCode.INVALID_QUERY.getMessage());
	}

	// optimistic-lock conflict (@Version) or lock wait timeout/deadlock: another request won the race, retrying is safe
	@ExceptionHandler(ConcurrencyFailureException.class)
	ResponseEntity<ApiResponse<Void>> handleConcurrency(ConcurrencyFailureException ex) {
		log.info("Concurrent update rejected: {}", ex.getMessage());
		return error(ErrorCode.CONCURRENT_UPDATE, ErrorCode.CONCURRENT_UPDATE.getMessage());
	}

	@ExceptionHandler(Exception.class)
	ResponseEntity<ApiResponse<Void>> handleUnexpected(Exception ex) {
		log.error("Unhandled exception", ex);
		// never echo ex.getMessage() to the client: it can leak SQL, class names or user data
		return error(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getMessage());
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		List<FieldViolation> errors = ex.getBindingResult()
			.getFieldErrors()
			.stream()
			.map(error -> new FieldViolation(error.getField(), error.getDefaultMessage()))
			.toList();
		ErrorCode code = ErrorCode.VALIDATION_FAILED;
		return ResponseEntity.status(code.getStatus()).headers(headers).body(ApiResponse.error(code.name(), code.getMessage(), errors));
	}

	// an upload above spring.servlet.multipart.max-file-size (avatar pictures). The parent class already handles this
	// exception, so it is overridden here: a second @ExceptionHandler for it would make startup fail as ambiguous.
	@Override
	protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		ErrorCode code = ErrorCode.IMAGE_INVALID;
		return ResponseEntity.status(code.getStatus()).headers(headers).body(ApiResponse.error(code.name(), "Ảnh tối đa 2 MB"));
	}

	// Spring's built-in errors (404, 405, malformed JSON, ...) get the same shape; code = HTTP status name, e.g. NOT_FOUND
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, status, request);
		if (response == null) {
			return null;
		}
		String message = response.getBody() instanceof ProblemDetail problem && problem.getDetail() != null ? problem.getDetail()
				: HttpStatus.valueOf(status.value()).getReasonPhrase();
		return ResponseEntity.status(response.getStatusCode())
			.headers(response.getHeaders())
			.body(ApiResponse.error(HttpStatus.valueOf(status.value()).name(), message));
	}

	private static ResponseEntity<ApiResponse<Void>> error(ErrorCode code, String message) {
		return ResponseEntity.status(code.getStatus()).body(ApiResponse.error(code.name(), message));
	}

}
