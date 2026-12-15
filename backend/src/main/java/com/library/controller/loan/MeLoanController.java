package com.library.controller.loan;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.loan.LoanResponse;
import com.library.dto.response.common.PageResponse;
import com.library.enums.LoanStatus;
import com.library.service.loan.LoanService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/loans")
public class MeLoanController {

	private final LoanService loanService;

	public MeLoanController(LoanService loanService) {
		this.loanService = loanService;
	}

	@GetMapping
	ApiResponse<PageResponse<LoanResponse>> list(@AuthenticationPrincipal Long userId, @RequestParam(required = false) LoanStatus status,
			@PageableDefault(sort = "borrowedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(loanService.myLoans(userId, status, pageable));
	}

	@PostMapping("/{id}/renew")
	ApiResponse<LoanResponse> renew(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
		return ApiResponse.ok(loanService.renew(id, userId));
	}

}
