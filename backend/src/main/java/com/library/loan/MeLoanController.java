package com.library.loan;

import com.library.common.PageResponse;
import com.library.loan.dto.LoanResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	PageResponse<LoanResponse> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) LoanStatus status,
			@PageableDefault(sort = "borrowedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return loanService.myLoans(Long.valueOf(jwt.getSubject()), status, pageable);
	}

	@PostMapping("/{id}/renew")
	LoanResponse renew(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		return loanService.renew(id, Long.valueOf(jwt.getSubject()));
	}

}
