package com.library.policy;

import com.library.policy.dto.PolicyRequest;
import com.library.policy.dto.PolicyResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PolicyService {

	private final LibraryPolicyRepository policies;

	public PolicyService(LibraryPolicyRepository policies) {
		this.policies = policies;
	}

	@Transactional(readOnly = true)
	public PolicyResponse get() {
		return toResponse(policy());
	}

	@Transactional
	public PolicyResponse update(PolicyRequest request, Long adminId) {
		LibraryPolicy policy = policy();
		policy.update(request.holdPeriodDays(), request.finePerDayMinor(), request.fineGraceDays(),
				request.fineCapMinor(), request.borrowBlockThresholdMinor(), adminId);
		policies.flush(); // so updatedAt in the response is the stored value
		return toResponse(policy);
	}

	public int holdPeriodDays() {
		return policy().getHoldPeriodDays();
	}

	public LibraryPolicy current() {
		return policy();
	}

	private LibraryPolicy policy() {
		return policies.findById(LibraryPolicy.ID).orElseThrow(() -> new IllegalStateException("library_policy row is missing"));
	}

	private static PolicyResponse toResponse(LibraryPolicy policy) {
		return new PolicyResponse(policy.getHoldPeriodDays(), policy.getFinePerDayMinor(), policy.getFineGraceDays(),
				policy.getFineCapMinor(), policy.getBorrowBlockThresholdMinor(), policy.getUpdatedAt());
	}

}
