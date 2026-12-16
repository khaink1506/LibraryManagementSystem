package com.library.controller.fine;

import com.library.dto.request.payment.RecordPaymentRequest;
import com.library.dto.request.fine.WaiveRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.fine.FineDetail;
import com.library.dto.response.fine.FineResponse;
import com.library.dto.response.fine.FineSummary;
import com.library.dto.response.common.PageResponse;
import com.library.enums.FineStatus;
import com.library.service.fine.FinePaymentService;
import com.library.service.fine.FineService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin/fines")
public class AdminFineController {

	private final FineService fineService;
	private final FinePaymentService paymentService;

	public AdminFineController(FineService fineService, FinePaymentService paymentService) {
		this.fineService = fineService;
		this.paymentService = paymentService;
	}

	@GetMapping("/summary")
	ApiResponse<FineSummary> summary() {
		return ApiResponse.success(fineService.summary());
	}

	@GetMapping("/{id}")
	ApiResponse<FineDetail> detail(@PathVariable Long id) {
		return ApiResponse.success(fineService.detail(id));
	}

	// money received at the desk (cash or a confirmed transfer); returns the fine with its payments
	@PostMapping("/{id}/payments")
	ApiResponse<FineDetail> recordPayment(@PathVariable Long id, @Valid @RequestBody RecordPaymentRequest request,
			@AuthenticationPrincipal Long adminId) {
		paymentService.recordAtDesk(id, request, adminId);
		return ApiResponse.success(fineService.detail(id));
	}

	@GetMapping
	ApiResponse<PageResponse<FineResponse>> list(@RequestParam(required = false) FineStatus status, @RequestParam(required = false) Long userId,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.success(fineService.list(status, userId, pageable));
	}

	@PostMapping("/{id}/waive")
	ApiResponse<FineResponse> waive(@PathVariable Long id, @Valid @RequestBody WaiveRequest request, @AuthenticationPrincipal Long adminId) {
		return ApiResponse.success(fineService.waive(id, request.getReason(), adminId));
	}

}
