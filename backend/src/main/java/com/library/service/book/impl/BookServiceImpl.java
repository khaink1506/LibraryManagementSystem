package com.library.service.book.impl;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.request.book.BookFilter;
import com.library.dto.request.book.BookRequest;
import com.library.dto.response.book.AdminBookRow;
import com.library.dto.response.book.AuthorCount;
import com.library.dto.response.book.BookResponse;
import com.library.dto.response.book.BookSummaryResponse;
import com.library.dto.response.book.GenreResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.book.YearRange;
import com.library.entity.Book;
import com.library.entity.BookInventoryEvent;
import com.library.enums.BookAvailability;
import com.library.enums.BookStatusFilter;
import com.library.enums.InventoryReason;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookInventoryEventRepository;
import com.library.repository.book.BookRepository;
import com.library.repository.book.BookSpecifications;
import com.library.service.book.BookService;
import com.library.service.book.GenreService;
import com.library.util.Csv;
import com.library.util.Isbn;
import com.library.util.LibraryTime;
import org.modelmapper.ModelMapper;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookServiceImpl implements BookService {

	private final ModelMapper modelMapper;

	private final BookRepository books;
	private final GenreService genreService;
	private final ApplicationEventPublisher events;
	private final BookInventoryEventRepository inventoryEvents;
	private final LibraryTime time;

	public BookServiceImpl(BookRepository books, GenreService genreService, ApplicationEventPublisher events,
			BookInventoryEventRepository inventoryEvents, LibraryTime time, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.books = books;
		this.genreService = genreService;
		this.events = events;
		this.inventoryEvents = inventoryEvents;
		this.time = time;
	}

	/** Genres in the filter include books of every descendant genre. */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<BookSummaryResponse> search(BookFilter filter, Pageable pageable) {
		return PageResponse.from(books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), pageable).map(b -> modelMapper.map(b, BookSummaryResponse.class)));
	}

	/** Up to 20 authors of active books whose name contains {@code q}, with their number of books. */
	@Transactional(readOnly = true)
	@Override
	public List<AuthorCount> authors(String q) {
		String pattern = "%" + (q == null ? "" : BookSpecifications.escapeLike(q.strip())) + "%";
		return books.findAuthors(pattern).stream()
			.map(row -> new AuthorCount((String) row[0], ((Number) row[1]).intValue()))
			.toList();
	}

	/** Oldest and newest publication year among active books; both null when no book has a year. */
	@Transactional(readOnly = true)
	@Override
	public YearRange yearRange() {
		Object[] row = books.findYearRange().get(0);
		return new YearRange(row[0] == null ? null : ((Number) row[0]).intValue(), row[1] == null ? null : ((Number) row[1]).intValue());
	}

	/** Active books borrowed most in the last 30 days; empty when nobody borrowed anything. */
	@Transactional(readOnly = true)
	@Override
	public List<BookSummaryResponse> popular(int limit) {
		List<Long> ids = books.findMostBorrowedSince(Instant.now().minus(30, ChronoUnit.DAYS), Math.max(1, Math.min(limit, 20)));
		Map<Long, Book> byId = books.findAllById(ids).stream().collect(Collectors.toMap(Book::getId, Function.identity()));
		// findAllById does not keep the ranking order
		return ids.stream().map(byId::get).map(b -> modelMapper.map(b, BookSummaryResponse.class)).toList();
	}

	@Transactional(readOnly = true)
	@Override
	public BookResponse get(Long id, boolean includeInactive) {
		Book book = books.findById(id)
			.filter(found -> includeInactive || found.isActive())
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		return toResponse(book);
	}

	/** @param adminId recorded in the inventory history */
	@Transactional
	@Override
	public BookResponse create(BookRequest request, Long adminId) {
		int copies = request.getTotalCopies() == null ? 0 : request.getTotalCopies();
		BookResponse created = save(new Book(copies), request);
		inventoryEvents.save(new BookInventoryEvent(created.getId(), adminId, 0, copies, InventoryReason.CREATED, Instant.now()));
		return created;
	}

	@Transactional
	@Override
	public BookResponse update(Long id, BookRequest request) {
		return save(find(id), request);
	}

	/** @param adminId recorded in the inventory history */
	@Transactional
	@Override
	public BookResponse changeTotalCopies(Long id, int totalCopies, Long adminId) {
		// same per-book lock as the reservation queue
		int before = books.findByIdForUpdate(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND)).getTotalCopies();
		if (books.changeTotalCopies(id, totalCopies) == 0) {
			throw notFoundOr(id, ErrorCode.INVENTORY_BELOW_IN_USE);
		}
		if (before != totalCopies) {
			inventoryEvents.save(new BookInventoryEvent(id, adminId, before, totalCopies, InventoryReason.ADJUSTED, Instant.now()));
		}
		events.publishEvent(new ShelfCopiesAdded(id));
		return toResponse(find(id));
	}

	/** The admin table: every filter of the catalog plus shown/hidden, with genre names and copy counts. */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<AdminBookRow> adminSearch(String q, List<Long> genreIds, BookAvailability availability, BookStatusFilter status,
			Pageable pageable) {
		BookFilter filter = adminFilter(q, genreIds, availability, status);
		Page<Book> page = books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), pageable);
		return new PageResponse<>(adminRows(page.getContent()), page.getNumber(), page.getSize(), page.getTotalElements(),
				page.getTotalPages());
	}

	/** Same rows as the admin table (at most {@value #EXPORT_LIMIT}), as CSV file content. */
	@Transactional(readOnly = true)
	@Override
	public byte[] adminExportCsv(String q, List<Long> genreIds, BookAvailability availability, BookStatusFilter status, Sort sort) {
		BookFilter filter = adminFilter(q, genreIds, availability, status);
		List<AdminBookRow> rows = adminRows(
				books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), PageRequest.of(0, EXPORT_LIMIT, sort)).getContent());
		DateTimeFormatter day = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(time.zone());
		return Csv.toBytes(List.of("ID", "ISBN", "Tên sách", "Tác giả", "Thể loại", "Tổng số bản", "Còn trên kệ",
				"Đang giữ", "Đang cho mượn", "Trạng thái", "Ngày tạo"),
				rows.stream().map(r -> List.of(String.valueOf(r.getId()), r.getIsbn() == null ? "" : r.getIsbn(), r.getTitle(), r.getAuthor(),
						String.join(", ", r.getGenres()), String.valueOf(r.getTotalCopies()), String.valueOf(r.getAvailableCopies()),
						String.valueOf(r.getOnHoldCopies()), String.valueOf(r.getBorrowedCopies()), r.isActive() ? "Đang hiện" : "Đã ẩn",
						day.format(r.getCreatedAt()))));
	}

	static final int EXPORT_LIMIT = 5000;

	// same filters as the public catalog, plus shown / hidden / both
	private static BookFilter adminFilter(String q, List<Long> genreIds, BookAvailability availability, BookStatusFilter status) {
		Boolean active = switch (status) {
			case ACTIVE -> true;
			case HIDDEN -> false;
			case ALL -> null;
		};
		return new BookFilter(q, genreIds, null, availability, null, null, null, active);
	}

	// one query for every genre name on the page
	private List<AdminBookRow> adminRows(List<Book> list) {
		Map<Long, String> names = genreService.findAllById(list.stream().flatMap(b -> b.getGenreIds().stream()).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(GenreResponse::getId, GenreResponse::getName));
		return list.stream().map(b -> new AdminBookRow(b.getId(), b.getIsbn(), b.getTitle(), b.getAuthor(), b.getCoverUrl(),
				b.getGenreIds().stream().map(names::get).filter(Objects::nonNull).sorted().toList(), b.getTotalCopies(),
				b.getAvailableCopies(), b.getOnHoldCopies(), b.getBorrowedCopies(), b.isActive(), b.getCreatedAt())).toList();
	}

	private Set<Long> expandGenres(BookFilter filter) {
		if (filter.getGenreIds() == null || filter.getGenreIds().isEmpty()) {
			return null;
		}
		Set<Long> ids = new HashSet<>();
		for (Long genreId : filter.getGenreIds()) {
			ids.addAll(genreService.subtreeIds(genreId));
		}
		return ids;
	}

	@Transactional
	@Override
	public void deactivate(Long id) {
		books.findByIdForUpdate(id);
		if (books.deactivateIfUnused(id) == 0) {
			throw notFoundOr(id, ErrorCode.BOOK_IN_USE);
		}
	}

	@Transactional
	@Override
	public BookResponse activate(Long id) {
		books.findByIdForUpdate(id);
		if (books.activate(id) == 0) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		events.publishEvent(new ShelfCopiesAdded(id));
		return toResponse(find(id));
	}

	private BookResponse save(Book book, BookRequest request) {
		if (genreService.findAllById(request.getGenreIds()).size() != request.getGenreIds().size()) {
			throw new BusinessException(ErrorCode.GENRE_NOT_FOUND);
		}
		book.updateDetails(Isbn.normalize(request.getIsbn()), request.getTitle(), request.getAuthor(), request.getPublisher(),
				request.getPublishedYear(), request.getLanguage(), request.getDescription(), request.getCoverUrl(), request.getGenreIds());
		try {
			return toResponse(books.saveAndFlush(book));
		}
		catch (DataIntegrityViolationException ex) {
			// the DB constraints are the source of truth; the message names the one that fired
			String cause = String.valueOf(ex.getMostSpecificCause().getMessage());
			throw new BusinessException(cause.contains("uk_books_isbn") ? ErrorCode.BOOK_ISBN_TAKEN : ErrorCode.GENRE_NOT_FOUND);
		}
	}

	private Book find(Long id) {
		return books.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	// a conditional UPDATE changing 0 rows means either "no such book" or "rule violated"
	private BusinessException notFoundOr(Long id, ErrorCode ruleViolated) {
		return new BusinessException(books.existsById(id) ? ruleViolated : ErrorCode.RESOURCE_NOT_FOUND);
	}

	private BookResponse toResponse(Book book) {
		List<GenreResponse> genres = genreService.findAllById(book.getGenreIds());
		BookResponse response = modelMapper.map(book, BookResponse.class);
		response.setGenres(genres);
		response.setWaitingCount(books.countWaiting(book.getId()));
		return response;
	}

}
