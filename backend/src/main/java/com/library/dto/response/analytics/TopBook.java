package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

// most borrowed books, with what the dashboard card shows
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TopBook {

	private Long id;
	private String title;
	private String author;
	private String coverUrl;
	private long count;
}
