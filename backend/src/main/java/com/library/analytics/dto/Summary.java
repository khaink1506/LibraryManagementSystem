package com.library.analytics.dto;

/**
 * @param titles books in the catalog (active), @param copies their total copies
 */
public record Summary(long titles, long copies, long activeLoans, long overdueLoans, long members,
		long openReservations, long unpaidFinesMinor) {
}
