package com.library.common.error;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns every exception into an RFC 9457 ProblemDetail with an extra "code" field.
 * Extending ResponseEntityExceptionHandler covers Spring MVC's own errors (404, 405, malformed JSON, ...).
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	public record FieldViolation(String field, String message) {
	}

	@ExceptionHandler(BusinessException.class)
	ProblemDetail handleBusiness(BusinessException ex) {
		return problem(ex.getCode(), ex.getMessage());
	}

	// must be declared so they are not swallowed by the catch-all below (403 would become 500)
	@ExceptionHandler(AuthenticationException.class)
	ProblemDetail handleUnauthenticated(AuthenticationException ex) {
		return problem(ErrorCode.UNAUTHENTICATED, ErrorCode.UNAUTHENTICATED.getMessage());
	}

	@ExceptionHandler(AccessDeniedException.class)
	ProblemDetail handleAccessDenied(AccessDeniedException ex) {
		return problem(ErrorCode.ACCESS_DENIED, ErrorCode.ACCESS_DENIED.getMessage());
	}

	// e.g. ?sort=unknownField from the client: a bad request, not a server error
	@ExceptionHandler(PropertyReferenceException.class)
	ProblemDetail handleBadProperty(PropertyReferenceException ex) {
		return problem(ErrorCode.INVALID_QUERY, ErrorCode.INVALID_QUERY.getMessage());
	}

	// optimistic-lock conflict (@Version) or lock wait timeout/deadlock: another request won the race, retrying is safe
	@ExceptionHandler(ConcurrencyFailureException.class)
	ProblemDetail handleConcurrency(ConcurrencyFailureException ex) {
		log.info("Concurrent update rejected: {}", ex.getMessage());
		return problem(ErrorCode.CONCURRENT_UPDATE, ErrorCode.CONCURRENT_UPDATE.getMessage());
	}

	@ExceptionHandler(Exception.class)
	ProblemDetail handleUnexpected(Exception ex) {
		log.error("Unhandled exception", ex);
		// never echo ex.getMessage() to the client: it can leak SQL, class names or user data
		return problem(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getMessage());
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		ProblemDetail body = problem(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.getMessage());
		List<FieldViolation> errors = ex.getBindingResult()
			.getFieldErrors()
			.stream()
			.map(error -> new FieldViolation(error.getField(), error.getDefaultMessage()))
			.toList();
		body.setProperty("errors", errors);
		return handleExceptionInternal(ex, body, headers, status, request);
	}

	// an upload above spring.servlet.multipart.max-file-size (avatar pictures). The parent class already handles this
	// exception, so it is overridden here: a second @ExceptionHandler for it would make startup fail as ambiguous.
	@Override
	protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return handleExceptionInternal(ex, problem(ErrorCode.IMAGE_INVALID, "Ảnh tối đa 2 MB"), headers,
				ErrorCode.IMAGE_INVALID.getStatus(), request);
	}

	// gives Spring's built-in errors a "code" too (e.g. NOT_FOUND, METHOD_NOT_ALLOWED) so the frontend handles one shape
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, status, request);
		if (response != null && response.getBody() instanceof ProblemDetail problem
				&& (problem.getProperties() == null || !problem.getProperties().containsKey("code"))) {
			problem.setProperty("code", HttpStatus.valueOf(status.value()).name());
		}
		return response;
	}

	private static ProblemDetail problem(ErrorCode code, String detail) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(code.getStatus(), detail);
		problem.setProperty("code", code.name());
		return problem;
	}

}
