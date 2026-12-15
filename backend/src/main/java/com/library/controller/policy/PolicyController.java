package com.library.controller.policy;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.policy.HoldPeriod;
import com.library.service.policy.PolicyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// the parts of the library policy readers may see; any signed-in user
@RestController
public class PolicyController {

	private final PolicyService policyService;

	public PolicyController(PolicyService policyService) {
		this.policyService = policyService;
	}

	// how long a READY copy waits at the desk, shown on the reservations page
	@GetMapping("/api/policy/hold-period")
	ApiResponse<HoldPeriod> holdPeriod() {
		return ApiResponse.ok(new HoldPeriod(policyService.holdPeriodDays()));
	}

}
