package com.library.controller.membership;

import java.util.List;

import com.library.dto.request.membership.AssignPlanRequest;
import com.library.dto.request.membership.PlanRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.membership.PlanResponse;
import com.library.dto.response.membership.SubscriptionResponse;
import com.library.dto.response.membership.SubscriptionRow;
import com.library.enums.SubscriptionStatus;
import com.library.service.membership.MembershipService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin")
public class AdminMembershipController {

	private final MembershipService membershipService;

	public AdminMembershipController(MembershipService membershipService) {
		this.membershipService = membershipService;
	}

	@GetMapping("/plans")
	ApiResponse<List<PlanResponse>> plans() {
		return ApiResponse.ok(membershipService.plans(true));
	}

	@PostMapping("/plans")
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<PlanResponse> create(@Valid @RequestBody PlanRequest request) {
		return ApiResponse.ok(membershipService.createPlan(request));
	}

	@PutMapping("/plans/{id}")
	ApiResponse<PlanResponse> update(@PathVariable Long id, @Valid @RequestBody PlanRequest request) {
		return ApiResponse.ok(membershipService.updatePlan(id, request));
	}

	@DeleteMapping("/plans/{id}")
	ApiResponse<Void> delete(@PathVariable Long id) {
		membershipService.deletePlan(id);
		return ApiResponse.ok();
	}

	// every reader's subscriptions, newest first; status: ACTIVE | EXPIRED | CANCELLED, q: reader name or email
	@GetMapping("/subscriptions")
	ApiResponse<PageResponse<SubscriptionRow>> subscriptions(@RequestParam(required = false) SubscriptionStatus status,
			@RequestParam(required = false) Long planId, @RequestParam(required = false) String q,
			@PageableDefault(sort = "startsAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(membershipService.subscriptions(status, planId, q, pageable));
	}

	@GetMapping("/users/{userId}/subscription")
	ApiResponse<SubscriptionResponse> subscription(@PathVariable Long userId) {
		return ApiResponse.ok(membershipService.currentSubscription(userId));
	}

	// the admin doing it comes from the token, never from the request body
	@PutMapping("/users/{userId}/subscription")
	ApiResponse<SubscriptionResponse> assign(@PathVariable Long userId, @Valid @RequestBody AssignPlanRequest request,
			@AuthenticationPrincipal Long adminId) {
		return ApiResponse.ok(membershipService.assign(userId, request.getPlanId(), adminId));
	}

}
