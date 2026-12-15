package com.library.controller.fine;

import com.library.dto.request.fine.PayFinesRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.payment.FinePaymentResponse;
import com.library.dto.response.common.PageResponse;
import com.library.service.fine.FinePaymentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
	ApiResponse<FinePaymentResponse> pay(@AuthenticationPrincipal Long userId, @Valid @RequestBody PayFinesRequest request) {
		return ApiResponse.ok(paymentService.pay(userId, request));
	}

	@GetMapping
	ApiResponse<PageResponse<FinePaymentResponse>> history(@AuthenticationPrincipal Long userId,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(paymentService.history(userId, pageable));
	}

	@GetMapping("/{code}")
	ApiResponse<FinePaymentResponse> receipt(@AuthenticationPrincipal Long userId, @PathVariable String code) {
		return ApiResponse.ok(paymentService.receipt(userId, code));
	}

}
