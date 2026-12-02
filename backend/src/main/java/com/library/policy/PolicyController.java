package com.library.policy;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// the parts of the library policy readers may see; any signed-in user
@RestController
public class PolicyController {

	private final PolicyService policyService;

	public PolicyController(PolicyService policyService) {
		this.policyService = policyService;
	}

	public record HoldPeriod(int holdPeriodDays) {
	}

	// how long a READY copy waits at the desk, shown on the reservations page
	@GetMapping("/api/policy/hold-period")
	HoldPeriod holdPeriod() {
		return new HoldPeriod(policyService.holdPeriodDays());
	}

}
