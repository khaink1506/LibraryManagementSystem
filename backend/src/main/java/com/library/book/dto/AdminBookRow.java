package com.library.book.dto;

import java.time.Instant;
import java.util.List;

// one row of the admin book table (and of the CSV export); borrowed = total - available - on hold
public record AdminBookRow(Long id, String isbn, String title, String author, String coverUrl, List<String> genres,
		int totalCopies, int availableCopies, int onHoldCopies, int borrowedCopies, boolean active, Instant createdAt) {
}
