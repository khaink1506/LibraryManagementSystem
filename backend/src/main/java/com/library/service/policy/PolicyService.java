package com.library.service.policy;

import com.library.dto.request.policy.PolicyRequest;
import com.library.dto.response.policy.PolicyResponse;
import com.library.entity.LibraryPolicy;

public interface PolicyService {

	PolicyResponse get();

	PolicyResponse update(PolicyRequest request, Long adminId);

	int holdPeriodDays();

	LibraryPolicy current();

}
