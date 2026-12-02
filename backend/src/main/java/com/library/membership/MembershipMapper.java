package com.library.membership;

import com.library.membership.dto.PlanResponse;
import com.library.membership.dto.SubscriptionResponse;

public final class MembershipMapper {

	private MembershipMapper() {
	}

	static final int PERIODS_PER_YEAR = 12;

	/** 12 periods at 20% off, rounded to the nearest 1,000đ. */
	public static long yearlyPrice(long periodPriceMinor) {
		long discounted = periodPriceMinor * PERIODS_PER_YEAR * 8 / 10;
		long rounded = (discounted + 500) / 1000 * 1000;
		// a tiny price would round to 0đ, which cannot be charged: keep it unrounded then
		return rounded > 0 ? rounded : discounted;
	}

	/** What billing=YEAR charges: the admin's yearly price if set, otherwise the automatic one. */
	public static long yearlyPrice(SubscriptionPlan plan) {
		return plan.getYearlyPriceMinor() != null ? plan.getYearlyPriceMinor() : yearlyPrice(plan.getPriceMinor());
	}

	public static PlanResponse toResponse(SubscriptionPlan plan) {
		return new PlanResponse(plan.getId(), plan.getCode(), plan.getName(), plan.getDescription(), plan.getPriceMinor(),
				yearlyPrice(plan), plan.getYearlyPriceMinor() == null, plan.getDurationDays(), plan.getMaxActiveLoans(), plan.getLoanPeriodDays(), plan.getMaxRenewals(),
				plan.getMaxActiveReservations(), plan.isDefaultPlan(), plan.isActive());
	}

	public static SubscriptionResponse toResponse(Subscription subscription, SubscriptionPlan plan) {
		return new SubscriptionResponse(subscription.getId(), toResponse(plan), subscription.getStatus(),
				subscription.getStartsAt(), subscription.getEndsAt());
	}

}
