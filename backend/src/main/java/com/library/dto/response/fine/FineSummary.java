package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * KPI cards of the admin fines page.
 *
 * @param collectedThisMonthMinor successful payments since the 1st of this month, online and at the desk
 * @param waivedMinor what was still owed when fines were waived
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FineSummary {

	private long outstandingMinor;
	private long outstandingCount;
	private long collectedThisMonthMinor;
	private long waivedMinor;
	private long waivedCount;
}
