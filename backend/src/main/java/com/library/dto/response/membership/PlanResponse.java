package com.library.dto.response.membership;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * @param yearlyPriceMinor what billing=YEAR charges: set by the admin, or 12 periods at 20% off (PlanPricing.yearlyPrice)
 * @param yearlyPriceAuto true when yearlyPriceMinor is the automatic one
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PlanResponse {

	private Long id;
	private String code;
	private String name;
	private String description;
	private long priceMinor;
	private long yearlyPriceMinor;
	private boolean yearlyPriceAuto;
	private Integer durationDays;
	private int maxActiveLoans;
	private int loanPeriodDays;
	private int maxRenewals;
	private int maxActiveReservations;
	private boolean defaultPlan;
	private boolean active;

}
