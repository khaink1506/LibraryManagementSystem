package com.library.service.book;

import java.util.List;

import com.library.dto.request.book.BookFilter;
import com.library.dto.request.book.BookRequest;
import com.library.dto.response.book.AdminBookRow;
import com.library.dto.response.book.AuthorCount;
import com.library.dto.response.book.BookResponse;
import com.library.dto.response.book.BookSummaryResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.book.YearRange;
import com.library.enums.BookAvailability;
import com.library.enums.BookStatusFilter;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public interface BookService {

	PageResponse<BookSummaryResponse> search(BookFilter filter, Pageable pageable);

	List<AuthorCount> authors(String q);

	YearRange yearRange();

	List<BookSummaryResponse> popular(int limit);

	BookResponse get(Long id, boolean includeInactive);

	BookResponse create(BookRequest request, Long adminId);

	BookResponse update(Long id, BookRequest request);

	BookResponse changeTotalCopies(Long id, int totalCopies, Long adminId);

	PageResponse<AdminBookRow> adminSearch(String q, List<Long> genreIds, BookAvailability availability, BookStatusFilter status,
			Pageable pageable);

	byte[] adminExportCsv(String q, List<Long> genreIds, BookAvailability availability, BookStatusFilter status, Sort sort);

	void deactivate(Long id);

	BookResponse activate(Long id);

}
