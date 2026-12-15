package com.library.controller.book;

import java.math.BigDecimal;
import java.util.List;

import com.library.dto.request.book.BookFilter;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.book.AuthorCount;
import com.library.dto.response.book.BookResponse;
import com.library.dto.response.book.BookSummaryResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.book.YearRange;
import com.library.enums.BookAvailability;
import com.library.service.book.BookService;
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
	ApiResponse<PageResponse<BookSummaryResponse>> search(@RequestParam(required = false) String q,
			@RequestParam(required = false) List<Long> genreId, @RequestParam(required = false) List<String> author,
			@RequestParam(required = false) BookAvailability availability,
			@RequestParam(required = false) BigDecimal minRating, @RequestParam(required = false) Integer yearFrom,
			@RequestParam(required = false) Integer yearTo, @PageableDefault(sort = "title") Pageable pageable) {
		return ApiResponse.ok(bookService.search(new BookFilter(q, genreId, author, availability, minRating, yearFrom, yearTo, true), pageable));
	}

	// author picker of the catalog filters
	@GetMapping("/authors")
	ApiResponse<List<AuthorCount>> authors(@RequestParam(required = false) String q) {
		return ApiResponse.ok(bookService.authors(q));
	}

	// bounds of the publication-year slider
	@GetMapping("/year-range")
	ApiResponse<YearRange> yearRange() {
		return ApiResponse.ok(bookService.yearRange());
	}

	// "Popular this month" on the home page
	@GetMapping("/popular")
	ApiResponse<List<BookSummaryResponse>> popular(@RequestParam(defaultValue = "10") int limit) {
		return ApiResponse.ok(bookService.popular(limit));
	}

	@GetMapping("/{id}")
	ApiResponse<BookResponse> get(@PathVariable Long id) {
		return ApiResponse.ok(bookService.get(id, false));
	}

}
