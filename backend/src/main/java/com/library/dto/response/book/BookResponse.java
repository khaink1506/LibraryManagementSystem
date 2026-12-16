package com.library.dto.response.book;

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
	// in display order; "author" above is the same names as one text
	private List<AuthorResponse> authors;
	private int totalCopies;
	private int availableCopies;
	private int borrowedCopies;
	private boolean active;

}
