package com.library.dto.response.book;


import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookSummaryResponse {

	private Long id;
	private String title;
	private String author;
	private Integer publishedYear;
	private String coverUrl;
	private int totalCopies;
	private int availableCopies;
	private boolean active;
	private String blurb;

}
