package com.library.dto.response.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

// one row of the admin book table; borrowed = total - available
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminBookRow {

	private Long id;
	private String isbn;
	private String title;
	private String author;
	private String coverUrl;
	private List<String> genres;
	private int totalCopies;
	private int availableCopies;
	private int borrowedCopies;
	private boolean active;
	private Instant createdAt;
}
