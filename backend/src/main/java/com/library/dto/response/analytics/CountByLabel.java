package com.library.dto.response.analytics;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/** A ranked row: a book or genre (id + label) and how many loans it had. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CountByLabel {

	private Long id;
	private String label;
	private long count;
}
