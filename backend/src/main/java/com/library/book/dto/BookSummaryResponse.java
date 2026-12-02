package com.library.book.dto;

import java.math.BigDecimal;

public record BookSummaryResponse(Long id, String title, String author, Integer publishedYear, String coverUrl,
		int totalCopies, int availableCopies, boolean active, BigDecimal avgRating, int reviewCount, String blurb) {
}
