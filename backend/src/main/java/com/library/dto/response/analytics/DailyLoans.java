package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/** Loans issued and returned on one calendar day (library time zone). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DailyLoans {

	private LocalDate date;
	private long borrowed;
	private long returned;
}
