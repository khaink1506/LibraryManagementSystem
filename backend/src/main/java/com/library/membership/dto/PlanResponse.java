package com.library.membership.dto;

/**
 * @param yearlyPriceMinor what billing=YEAR charges: set by the admin, or 12 periods at 20% off (MembershipMapper.yearlyPrice)
 * @param yearlyPriceAuto true when yearlyPriceMinor is the automatic one
 */
public record PlanResponse(Long id, String code, String name, String description, long priceMinor, long yearlyPriceMinor,
		boolean yearlyPriceAuto, Integer durationDays,
		int maxActiveLoans, int loanPeriodDays, int maxRenewals, int maxActiveReservations, boolean defaultPlan,
		boolean active) {
}
