package com.library.util;

/**
 * DESIGN.md §4: min(max(0, days late − grace) × rate, cap). Used for real fines on return and for the estimate
 * shown while a book is still out; a fine already recorded is never lowered (see Fine.accrue).
 */
public final class FineCalculator {

	private FineCalculator() {
	}

	public static long amount(long overdueDays, int graceDays, long ratePerDay, long cap) {
		long chargeable = Math.max(0, overdueDays - graceDays);
		return Math.min(chargeable * ratePerDay, cap);
	}

}
