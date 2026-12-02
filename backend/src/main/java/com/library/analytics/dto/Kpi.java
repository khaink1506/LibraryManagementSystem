package com.library.analytics.dto;

import java.util.List;

/**
 * One dashboard KPI over the chosen range.
 *
 * @param value at the end of the range (books, active and overdue loans) or summed over it (revenue)
 * @param previous the same figure for the range of equal length just before, for the trend pill
 * @param series one value per day of the range, for the sparkline
 */
public record Kpi(String key, long value, long previous, List<Long> series) {
}
