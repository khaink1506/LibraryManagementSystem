package com.library.service.membership.impl;

import com.library.service.payment.impl.MockGateway;

import com.library.dto.request.membership.PurchaseRequest;
import com.library.dto.response.membership.PurchaseResponse;
import com.library.dto.response.membership.SubscriptionResponse;
import com.library.entity.SubscriptionPayment;
import com.library.entity.SubscriptionPlan;
import com.library.enums.BillingCycle;
import com.library.enums.PaymentMethod;
import com.library.enums.PaymentStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.membership.SubscriptionPaymentRepository;
import com.library.repository.membership.SubscriptionPlanRepository;
import com.library.service.membership.MembershipService;
import com.library.service.membership.SubscriptionPurchaseService;
import com.library.util.LibraryTime;
import com.library.util.PlanPricing;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A reader buys or renews a plan through the simulated gateway (see {@link MockGateway}). The plan change itself is
 * {@link MembershipService#assign}: same plan = extend, another plan = starts now (no refund for the old one).
 */
@Service
public class SubscriptionPurchaseServiceImpl implements SubscriptionPurchaseService {

	private final SubscriptionPlanRepository plans;
	private final SubscriptionPaymentRepository payments;
	private final MembershipService membershipService;
	private final MockGateway gateway;
	private final LibraryTime time;

	public SubscriptionPurchaseServiceImpl(SubscriptionPlanRepository plans, SubscriptionPaymentRepository payments,
			MembershipService membershipService, MockGateway gateway, LibraryTime time) {
		this.plans = plans;
		this.payments = payments;
		this.membershipService = membershipService;
		this.gateway = gateway;
		this.time = time;
	}

	/** A declined payment is recorded as FAILED and returned normally (the plan is unchanged), so the reader can retry. */
	@Transactional
	@Override
	public PurchaseResponse purchase(Long userId, PurchaseRequest request) {
		SubscriptionPlan plan = plans.findById(request.getPlanId())
			.filter(SubscriptionPlan::isActive)
			.orElseThrow(() -> new BusinessException(ErrorCode.PLAN_NOT_AVAILABLE));
		if (plan.isDefaultPlan()) {
			throw new BusinessException(ErrorCode.DEFAULT_PLAN_NOT_FOR_SALE);
		}
		boolean yearly = request.getBilling() == BillingCycle.YEAR;
		int periods = yearly ? PlanPricing.PERIODS_PER_YEAR : 1;
		long amount = yearly ? PlanPricing.yearlyPrice(plan) : plan.getPriceMinor();

		boolean approved = gateway.approves(request.getMethod(), request.getCardLast4());
		// assign() locks the user row, so two purchases of the same reader run one after the other
		SubscriptionResponse subscription = approved ? membershipService.assign(userId, plan.getId(), null, periods) : null;
		SubscriptionPayment payment = payments.save(new SubscriptionPayment(userId, plan.getId(),
				gateway.newCode("SUB", payments::existsByCode), request.getBilling(), periods, request.getMethod(), amount,
				approved ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED,
				request.getMethod() == PaymentMethod.CARD ? request.getCardLast4() : null, time.now()));
		return new PurchaseResponse(payment.getCode(), plan.getName(), payment.getBilling(), payment.getPeriods(),
				payment.getMethod(), payment.getAmountMinor(), payment.getStatus(), payment.getCardLast4(),
				payment.getCreatedAt(), subscription);
	}

}
