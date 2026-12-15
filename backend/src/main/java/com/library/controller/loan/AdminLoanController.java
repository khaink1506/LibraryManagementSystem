package com.library.controller.loan;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.loan.LoanResponse;
import com.library.service.loan.LoanService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin/loans")
public class AdminLoanController {

	private final LoanService loanService;

	public AdminLoanController(LoanService loanService) {
		this.loanService = loanService;
	}

	@PostMapping("/{id}/remind")
	ApiResponse<LoanResponse> remind(@PathVariable Long id) {
		return ApiResponse.ok(loanService.remind(id));
	}

}
