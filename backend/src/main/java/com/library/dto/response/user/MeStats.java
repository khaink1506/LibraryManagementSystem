package com.library.dto.response.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

// booksRead: loans returned; reviewsWritten: reviews of the reader
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MeStats {

	private long booksRead;
	private long reviewsWritten;
}
