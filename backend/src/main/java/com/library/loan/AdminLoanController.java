package com.library.loan;

import com.library.loan.dto.LoanResponse;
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
	LoanResponse remind(@PathVariable Long id) {
		return loanService.remind(id);
	}

}
