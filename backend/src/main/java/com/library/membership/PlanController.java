package com.library.membership;

import java.util.List;

import com.library.membership.dto.PlanResponse;
import com.library.membership.dto.PurchaseRequest;
import com.library.membership.dto.PurchaseResponse;
import com.library.membership.dto.SubscriptionResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	List<PlanResponse> plans() {
		return membershipService.plans(false);
	}

	@GetMapping("/api/me/subscription")
	SubscriptionResponse mySubscription(@AuthenticationPrincipal Jwt jwt) {
		return membershipService.currentSubscription(Long.valueOf(jwt.getSubject()));
	}

	// buy, renew (same plan) or switch plan through the simulated gateway; 201 for declined payments too
	@PostMapping("/api/me/subscription")
	@ResponseStatus(HttpStatus.CREATED)
	PurchaseResponse purchase(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PurchaseRequest request) {
		return purchaseService.purchase(Long.valueOf(jwt.getSubject()), request);
	}

	// drop the paid plan: back to the default plan now, no refund
	@DeleteMapping("/api/me/subscription")
	SubscriptionResponse cancel(@AuthenticationPrincipal Jwt jwt) {
		return membershipService.cancelToDefault(Long.valueOf(jwt.getSubject()));
	}

}
