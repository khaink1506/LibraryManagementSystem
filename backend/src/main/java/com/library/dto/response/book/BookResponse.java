package com.library.dto.response.book;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookResponse {

	private Long id;
	private String isbn;
	private String title;
	private String author;
	private String publisher;
	private Integer publishedYear;
	private String language;
	private String description;
	private String coverUrl;
	private List<GenreResponse> genres;
	private int totalCopies;
	private int availableCopies;
	private int onHoldCopies;
	private int borrowedCopies;
	private boolean active;
	private BigDecimal avgRating;
	private int reviewCount;
	private int waitingCount;

}
