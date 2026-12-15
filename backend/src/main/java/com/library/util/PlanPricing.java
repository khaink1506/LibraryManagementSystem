package com.library.util;

import com.library.entity.SubscriptionPlan;

/** Plan prices for billing=YEAR. */
public final class PlanPricing {

	public static final int PERIODS_PER_YEAR = 12;

	private PlanPricing() {
	}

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

}
