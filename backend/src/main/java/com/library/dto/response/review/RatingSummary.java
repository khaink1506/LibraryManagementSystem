package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

// counts.get(0) = number of 1-star reviews ... counts.get(4) = number of 5-star reviews
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RatingSummary {

	private List<Long> counts;
}
