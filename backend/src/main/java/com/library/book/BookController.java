package com.library.book;

import java.math.BigDecimal;
import java.util.List;

import com.library.book.dto.BookResponse;
import com.library.book.dto.BookSummaryResponse;
import com.library.common.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// public catalog: only active books
@RestController
@RequestMapping("/api/books")
public class BookController {

	private final BookService bookService;

	public BookController(BookService bookService) {
		this.bookService = bookService;
	}

	// list params repeat: ?genreId=3&genreId=7&author=A&author=B
	@GetMapping
	PageResponse<BookSummaryResponse> search(@RequestParam(required = false) String q,
			@RequestParam(required = false) List<Long> genreId, @RequestParam(required = false) List<String> author,
			@RequestParam(required = false) BookFilter.Availability availability,
			@RequestParam(required = false) BigDecimal minRating, @RequestParam(required = false) Integer yearFrom,
			@RequestParam(required = false) Integer yearTo, @PageableDefault(sort = "title") Pageable pageable) {
		return bookService.search(new BookFilter(q, genreId, author, availability, minRating, yearFrom, yearTo, true), pageable);
	}

	// author picker of the catalog filters
	@GetMapping("/authors")
	List<BookService.AuthorCount> authors(@RequestParam(required = false) String q) {
		return bookService.authors(q);
	}

	// bounds of the publication-year slider
	@GetMapping("/year-range")
	BookService.YearRange yearRange() {
		return bookService.yearRange();
	}

	// "Popular this month" on the home page
	@GetMapping("/popular")
	List<BookSummaryResponse> popular(@RequestParam(defaultValue = "10") int limit) {
		return bookService.popular(limit);
	}

	@GetMapping("/{id}")
	BookResponse get(@PathVariable Long id) {
		return bookService.get(id, false);
	}

}
