package com.library.membership;

import com.library.common.LibraryTime;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.membership.dto.PurchaseRequest;
import com.library.membership.dto.PurchaseResponse;
import com.library.membership.dto.SubscriptionResponse;
import com.library.payment.MockGateway;
import com.library.payment.PaymentMethod;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A reader buys or renews a plan through the simulated gateway (see {@link MockGateway}). The plan change itself is
 * {@link MembershipService#assign}: same plan = extend, another plan = starts now (no refund for the old one).
 */
@Service
public class SubscriptionPurchaseService {

	private final SubscriptionPlanRepository plans;
	private final SubscriptionPaymentRepository payments;
	private final MembershipService membershipService;
	private final MockGateway gateway;
	private final LibraryTime time;

	public SubscriptionPurchaseService(SubscriptionPlanRepository plans, SubscriptionPaymentRepository payments,
			MembershipService membershipService, MockGateway gateway, LibraryTime time) {
		this.plans = plans;
		this.payments = payments;
		this.membershipService = membershipService;
		this.gateway = gateway;
		this.time = time;
	}

	/** A declined payment is recorded as FAILED and returned normally (the plan is unchanged), so the reader can retry. */
	@Transactional
	public PurchaseResponse purchase(Long userId, PurchaseRequest request) {
		SubscriptionPlan plan = plans.findById(request.planId())
			.filter(SubscriptionPlan::isActive)
			.orElseThrow(() -> new BusinessException(ErrorCode.PLAN_NOT_AVAILABLE));
		if (plan.isDefaultPlan()) {
			throw new BusinessException(ErrorCode.DEFAULT_PLAN_NOT_FOR_SALE);
		}
		boolean yearly = request.billing() == SubscriptionPayment.Billing.YEAR;
		int periods = yearly ? MembershipMapper.PERIODS_PER_YEAR : 1;
		long amount = yearly ? MembershipMapper.yearlyPrice(plan) : plan.getPriceMinor();

		boolean approved = gateway.approves(request.method(), request.cardLast4());
		// assign() locks the user row, so two purchases of the same reader run one after the other
		SubscriptionResponse subscription = approved ? membershipService.assign(userId, plan.getId(), null, periods) : null;
		SubscriptionPayment payment = payments.save(new SubscriptionPayment(userId, plan.getId(),
				gateway.newCode("SUB", payments::existsByCode), request.billing(), periods, request.method(), amount,
				approved ? SubscriptionPayment.Status.SUCCEEDED : SubscriptionPayment.Status.FAILED,
				request.method() == PaymentMethod.CARD ? request.cardLast4() : null, time.now()));
		return new PurchaseResponse(payment.getCode(), plan.getName(), payment.getBilling(), payment.getPeriods(),
				payment.getMethod(), payment.getAmountMinor(), payment.getStatus(), payment.getCardLast4(),
				payment.getCreatedAt(), subscription);
	}

}
