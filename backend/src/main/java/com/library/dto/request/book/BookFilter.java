package com.library.dto.request.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

import com.library.enums.BookAvailability;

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
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookFilter {

	private String q;
	private List<Long> genreIds;
	private List<String> authors;
	private BookAvailability availability;
	private BigDecimal minRating;
	private Integer yearFrom;
	private Integer yearTo;
	private Boolean active;
}
