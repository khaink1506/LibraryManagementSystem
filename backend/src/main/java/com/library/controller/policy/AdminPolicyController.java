package com.library.controller.policy;

import com.library.dto.request.policy.PolicyRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.policy.PolicyResponse;
import com.library.service.policy.PolicyService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
	ApiResponse<PolicyResponse> get() {
		return ApiResponse.success(policyService.get());
	}

	@PutMapping
	ApiResponse<PolicyResponse> update(@Valid @RequestBody PolicyRequest request, @AuthenticationPrincipal Long adminId) {
		return ApiResponse.success(policyService.update(request, adminId));
	}

}
