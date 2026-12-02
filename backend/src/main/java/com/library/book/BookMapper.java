package com.library.book;

import java.util.List;

import com.library.book.dto.BookResponse;
import com.library.book.dto.BookSummaryResponse;
import com.library.genre.dto.GenreResponse;

public final class BookMapper {

	private BookMapper() {
	}

	public static BookSummaryResponse toSummary(Book book) {
		return new BookSummaryResponse(book.getId(), book.getTitle(), book.getAuthor(), book.getPublishedYear(),
				book.getCoverUrl(), book.getTotalCopies(), book.getAvailableCopies(), book.isActive(), book.getAvgRating(),
				book.getReviewCount(), blurb(book.getDescription()));
	}

	private static final int BLURB_LENGTH = 220;

	// start of the description for list views, cut at a word boundary
	static String blurb(String description) {
		if (description == null || description.isBlank()) {
			return null;
		}
		String text = description.strip().replaceAll("\\s+", " ");
		if (text.length() <= BLURB_LENGTH) {
			return text;
		}
		int cut = text.lastIndexOf(' ', BLURB_LENGTH);
		return text.substring(0, cut > 0 ? cut : BLURB_LENGTH) + "…";
	}

	// waitingCount: readers queued for this book (reservations still WAITING)
	public static BookResponse toResponse(Book book, List<GenreResponse> genres, int waitingCount) {
		return new BookResponse(book.getId(), book.getIsbn(), book.getTitle(), book.getAuthor(), book.getPublisher(),
				book.getPublishedYear(), book.getLanguage(), book.getDescription(), book.getCoverUrl(), genres,
				book.getTotalCopies(), book.getAvailableCopies(), book.getOnHoldCopies(), book.getBorrowedCopies(),
				book.isActive(), book.getAvgRating(), book.getReviewCount(), waitingCount);
	}

}
