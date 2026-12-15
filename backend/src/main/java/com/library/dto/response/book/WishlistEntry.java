package com.library.dto.response.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

// notifyWhenAvailable: "Báo khi có sách" is on for this book ("notify" is taken by Object.notify())
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WishlistEntry {

	private BookSummaryResponse book;
	private boolean notifyWhenAvailable;
}
