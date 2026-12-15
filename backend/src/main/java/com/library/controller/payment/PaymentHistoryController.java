package com.library.controller.payment;

import java.util.List;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.payment.PaymentRecord;
import com.library.service.payment.PaymentHistoryService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PaymentHistoryController {

	private final PaymentHistoryService paymentHistoryService;

	public PaymentHistoryController(PaymentHistoryService paymentHistoryService) {
		this.paymentHistoryService = paymentHistoryService;
	}

	@GetMapping("/api/me/payments")
	ApiResponse<List<PaymentRecord>> history(@AuthenticationPrincipal Long userId) {
		return ApiResponse.ok(paymentHistoryService.historyOf(userId));
	}

	// the same list for any reader, for the admin's user drawer (ADMIN only: SecurityConfig /api/admin/**)
	@GetMapping("/api/admin/users/{userId}/payments")
	ApiResponse<List<PaymentRecord>> historyForAdmin(@PathVariable Long userId) {
		return ApiResponse.ok(paymentHistoryService.historyOf(userId));
	}

}
