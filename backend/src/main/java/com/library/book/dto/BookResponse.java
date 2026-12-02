package com.library.book.dto;

import java.math.BigDecimal;
import java.util.List;

import com.library.genre.dto.GenreResponse;

public record BookResponse(Long id, String isbn, String title, String author, String publisher, Integer publishedYear,
		String language, String description, String coverUrl, List<GenreResponse> genres, int totalCopies,
		int availableCopies, int onHoldCopies, int borrowedCopies, boolean active, BigDecimal avgRating, int reviewCount,
		int waitingCount) {
}
