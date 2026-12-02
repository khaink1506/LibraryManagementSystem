package com.library.fine;

import com.library.common.PageResponse;
import com.library.fine.dto.FineDetail;
import com.library.fine.dto.FineResponse;
import com.library.fine.dto.FineSummary;
import com.library.fine.dto.RecordPaymentRequest;
import com.library.fine.dto.WaiveRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	FineSummary summary() {
		return fineService.summary();
	}

	@GetMapping("/{id}")
	FineDetail detail(@PathVariable Long id) {
		return fineService.detail(id);
	}

	// money received at the desk (cash or a confirmed transfer); returns the fine with its payments
	@PostMapping("/{id}/payments")
	FineDetail recordPayment(@PathVariable Long id, @Valid @RequestBody RecordPaymentRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		paymentService.recordAtDesk(id, request, Long.valueOf(jwt.getSubject()));
		return fineService.detail(id);
	}

	@GetMapping
	PageResponse<FineResponse> list(@RequestParam(required = false) FineStatus status, @RequestParam(required = false) Long userId,
			@PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return fineService.list(status, userId, pageable);
	}

	@PostMapping("/{id}/waive")
	FineResponse waive(@PathVariable Long id, @Valid @RequestBody WaiveRequest request, @AuthenticationPrincipal Jwt jwt) {
		return fineService.waive(id, request.reason(), Long.valueOf(jwt.getSubject()));
	}

}
