package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * One dashboard KPI over the chosen range.
 *
 * @param value at the end of the range (books, active and overdue loans) or summed over it (revenue)
 * @param previous the same figure for the range of equal length just before, for the trend pill
 * @param series one value per day of the range, for the sparkline
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Kpi {

	private String key;
	private long value;
	private long previous;
	private List<Long> series;
}
