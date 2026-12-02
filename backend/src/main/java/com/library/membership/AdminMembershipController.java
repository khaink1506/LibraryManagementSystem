package com.library.membership;

import java.util.List;

import com.library.membership.dto.AssignPlanRequest;
import com.library.membership.dto.PlanRequest;
import com.library.membership.dto.PlanResponse;
import com.library.common.PageResponse;
import com.library.membership.dto.SubscriptionResponse;
import com.library.membership.dto.SubscriptionRow;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
	List<PlanResponse> plans() {
		return membershipService.plans(true);
	}

	@PostMapping("/plans")
	@ResponseStatus(HttpStatus.CREATED)
	PlanResponse create(@Valid @RequestBody PlanRequest request) {
		return membershipService.createPlan(request);
	}

	@PutMapping("/plans/{id}")
	PlanResponse update(@PathVariable Long id, @Valid @RequestBody PlanRequest request) {
		return membershipService.updatePlan(id, request);
	}

	@DeleteMapping("/plans/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void delete(@PathVariable Long id) {
		membershipService.deletePlan(id);
	}

	// every reader's subscriptions, newest first; status: ACTIVE | EXPIRED | CANCELLED, q: reader name or email
	@GetMapping("/subscriptions")
	PageResponse<SubscriptionRow> subscriptions(@RequestParam(required = false) SubscriptionStatus status,
			@RequestParam(required = false) Long planId, @RequestParam(required = false) String q,
			@PageableDefault(sort = "startsAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return membershipService.subscriptions(status, planId, q, pageable);
	}

	@GetMapping("/users/{userId}/subscription")
	SubscriptionResponse subscription(@PathVariable Long userId) {
		return membershipService.currentSubscription(userId);
	}

	// the admin doing it comes from the token, never from the request body
	@PutMapping("/users/{userId}/subscription")
	SubscriptionResponse assign(@PathVariable Long userId, @Valid @RequestBody AssignPlanRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		return membershipService.assign(userId, request.planId(), Long.valueOf(jwt.getSubject()));
	}

}
