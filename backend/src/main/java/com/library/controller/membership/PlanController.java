package com.library.controller.membership;

import java.util.List;

import com.library.dto.request.membership.PurchaseRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.membership.PlanResponse;
import com.library.dto.response.membership.PurchaseResponse;
import com.library.dto.response.membership.SubscriptionResponse;
import com.library.service.membership.MembershipService;
import com.library.service.membership.SubscriptionPurchaseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PlanController {

	private final MembershipService membershipService;
	private final SubscriptionPurchaseService purchaseService;

	public PlanController(MembershipService membershipService, SubscriptionPurchaseService purchaseService) {
		this.membershipService = membershipService;
		this.purchaseService = purchaseService;
	}

	// public: the plan list is shown to visitors
	@GetMapping("/api/plans")
	ApiResponse<List<PlanResponse>> plans() {
		return ApiResponse.ok(membershipService.plans(false));
	}

	@GetMapping("/api/me/subscription")
	ApiResponse<SubscriptionResponse> mySubscription(@AuthenticationPrincipal Long userId) {
		return ApiResponse.ok(membershipService.currentSubscription(userId));
	}

	// buy, renew (same plan) or switch plan through the simulated gateway; 201 for declined payments too
	@PostMapping("/api/me/subscription")
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<PurchaseResponse> purchase(@AuthenticationPrincipal Long userId, @Valid @RequestBody PurchaseRequest request) {
		return ApiResponse.ok(purchaseService.purchase(userId, request));
	}

	// drop the paid plan: back to the default plan now, no refund
	@DeleteMapping("/api/me/subscription")
	ApiResponse<SubscriptionResponse> cancel(@AuthenticationPrincipal Long userId) {
		return ApiResponse.ok(membershipService.cancelToDefault(userId));
	}

}
