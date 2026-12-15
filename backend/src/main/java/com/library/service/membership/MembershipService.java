package com.library.service.membership;

import java.util.List;

import com.library.dto.request.membership.PlanRequest;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.membership.PlanResponse;
import com.library.dto.response.membership.SubscriptionResponse;
import com.library.dto.response.membership.SubscriptionRow;
import com.library.enums.SubscriptionStatus;
import org.springframework.data.domain.Pageable;

public interface MembershipService {

	List<PlanResponse> plans(boolean includeInactive);

	PlanResponse createPlan(PlanRequest request);

	PlanResponse updatePlan(Long id, PlanRequest request);

	PageResponse<SubscriptionRow> subscriptions(SubscriptionStatus status, Long planId, String q, Pageable pageable);

	void deletePlan(Long id);

	void assignDefaultPlan(Long userId);

	PlanResponse currentPlan(Long userId);

	SubscriptionResponse currentSubscription(Long userId);

	SubscriptionResponse assign(Long userId, Long planId, Long assignedBy);

	SubscriptionResponse assign(Long userId, Long planId, Long assignedBy, int periods);

	SubscriptionResponse cancelToDefault(Long userId);

}
