package com.library.fine;

import com.library.common.PageResponse;
import com.library.fine.dto.FinePaymentResponse;
import com.library.fine.dto.PayFinesRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// the signed-in reader's own fine payments (simulated gateway, see FinePaymentService)
@RestController
@RequestMapping("/api/me/fines/payments")
public class FinePaymentController {

	private final FinePaymentService paymentService;

	public FinePaymentController(FinePaymentService paymentService) {
		this.paymentService = paymentService;
	}

	// 201 for declined payments too: the attempt is recorded; its status says whether it went through
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	FinePaymentResponse pay(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PayFinesRequest request) {
		return paymentService.pay(userId(jwt), request);
	}

	@GetMapping
	PageResponse<FinePaymentResponse> history(@AuthenticationPrincipal Jwt jwt,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return paymentService.history(userId(jwt), pageable);
	}

	@GetMapping("/{code}")
	FinePaymentResponse receipt(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
		return paymentService.receipt(userId(jwt), code);
	}

	private static Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}

}
