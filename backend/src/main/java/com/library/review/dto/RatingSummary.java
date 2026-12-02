package com.library.review.dto;

import java.util.List;

// counts.get(0) = number of 1-star reviews ... counts.get(4) = number of 5-star reviews
public record RatingSummary(List<Long> counts) {
}
