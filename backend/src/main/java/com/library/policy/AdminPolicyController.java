package com.library.policy;

import com.library.policy.dto.PolicyRequest;
import com.library.policy.dto.PolicyResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin/policy")
public class AdminPolicyController {

	private final PolicyService policyService;

	public AdminPolicyController(PolicyService policyService) {
		this.policyService = policyService;
	}

	@GetMapping
	PolicyResponse get() {
		return policyService.get();
	}

	@PutMapping
	PolicyResponse update(@Valid @RequestBody PolicyRequest request, @AuthenticationPrincipal Jwt jwt) {
		return policyService.update(request, Long.valueOf(jwt.getSubject()));
	}

}
