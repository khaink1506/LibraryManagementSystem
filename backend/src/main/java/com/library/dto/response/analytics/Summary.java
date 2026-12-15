package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * @param titles books in the catalog (active), @param copies their total copies
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Summary {

	private long titles;
	private long copies;
	private long activeLoans;
	private long overdueLoans;
	private long members;
	private long openReservations;
	private long unpaidFinesMinor;
}
