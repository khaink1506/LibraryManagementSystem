package com.library.book;

import java.math.BigDecimal;
import java.util.List;

/**
 * Catalog search filters; null or empty means "no condition". Filters combine with AND, values inside a list with OR.
 *
 * @param genreIds books in any of these genres or their descendants
 * @param authors exact author names (case-insensitive through the column collation)
 * @param availability null = every book
 * @param minRating average rating at least this
 * @param yearFrom first publication year, inclusive
 * @param yearTo last publication year, inclusive
 * @param active true = shown in the catalog, false = hidden, null = both (admin list)
 */
public record BookFilter(String q, List<Long> genreIds, List<String> authors, Availability availability, BigDecimal minRating,
		Integer yearFrom, Integer yearTo, Boolean active) {

	public enum Availability {
		/** at least one copy on the shelf */
		AVAILABLE,
		/** no copy on the shelf: readers can only join the queue */
		OUT_OF_STOCK
	}


}
