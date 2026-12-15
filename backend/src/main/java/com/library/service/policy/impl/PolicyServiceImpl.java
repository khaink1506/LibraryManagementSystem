package com.library.service.policy.impl;

import com.library.dto.request.policy.PolicyRequest;
import com.library.dto.response.policy.PolicyResponse;
import com.library.entity.LibraryPolicy;
import com.library.repository.policy.LibraryPolicyRepository;
import com.library.service.policy.PolicyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PolicyServiceImpl implements PolicyService {

	private final LibraryPolicyRepository policies;

	public PolicyServiceImpl(LibraryPolicyRepository policies) {
		this.policies = policies;
	}

	@Transactional(readOnly = true)
	@Override
	public PolicyResponse get() {
		return toResponse(policy());
	}

	@Transactional
	@Override
	public PolicyResponse update(PolicyRequest request, Long adminId) {
		LibraryPolicy policy = policy();
		policy.update(request.getHoldPeriodDays(), request.getFinePerDayMinor(), request.getFineGraceDays(),
				request.getFineCapMinor(), request.getBorrowBlockThresholdMinor(), adminId);
		policies.flush(); // so updatedAt in the response is the stored value
		return toResponse(policy);
	}

	@Override
	public int holdPeriodDays() {
		return policy().getHoldPeriodDays();
	}

	@Override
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
