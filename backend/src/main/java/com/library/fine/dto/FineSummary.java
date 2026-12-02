package com.library.fine.dto;

/**
 * KPI cards of the admin fines page.
 *
 * @param collectedThisMonthMinor successful payments since the 1st of this month, online and at the desk
 * @param waivedMinor what was still owed when fines were waived
 */
public record FineSummary(long outstandingMinor, long outstandingCount, long collectedThisMonthMinor, long waivedMinor,
		long waivedCount) {
}
