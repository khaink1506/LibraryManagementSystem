package com.library.book;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.book.dto.AdminBookRow;
import com.library.book.dto.BookRequest;
import com.library.book.dto.BookResponse;
import com.library.book.dto.BookSummaryResponse;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.genre.GenreService;
import com.library.genre.dto.GenreResponse;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookService {

	private final BookRepository books;
	private final GenreService genreService;
	private final ApplicationEventPublisher events;
	private final BookInventoryEventRepository inventoryEvents;

	public BookService(BookRepository books, GenreService genreService, ApplicationEventPublisher events,
			BookInventoryEventRepository inventoryEvents) {
		this.books = books;
		this.genreService = genreService;
		this.events = events;
		this.inventoryEvents = inventoryEvents;
	}

	/** Genres in the filter include books of every descendant genre. */
	@Transactional(readOnly = true)
	public PageResponse<BookSummaryResponse> search(BookFilter filter, Pageable pageable) {
		return PageResponse.from(books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), pageable).map(BookMapper::toSummary));
	}

	/** Up to 20 authors of active books whose name contains {@code q}, with their number of books. */
	@Transactional(readOnly = true)
	public List<AuthorCount> authors(String q) {
		String pattern = "%" + (q == null ? "" : BookSpecifications.escapeLike(q.strip())) + "%";
		return books.findAuthors(pattern).stream()
			.map(row -> new AuthorCount((String) row[0], ((Number) row[1]).intValue()))
			.toList();
	}

	/** Oldest and newest publication year among active books; both null when no book has a year. */
	@Transactional(readOnly = true)
	public YearRange yearRange() {
		Object[] row = books.findYearRange().get(0);
		return new YearRange(row[0] == null ? null : ((Number) row[0]).intValue(), row[1] == null ? null : ((Number) row[1]).intValue());
	}

	public record AuthorCount(String name, int bookCount) {
	}

	public record YearRange(Integer min, Integer max) {
	}

	/** Active books borrowed most in the last 30 days; empty when nobody borrowed anything. */
	@Transactional(readOnly = true)
	public List<BookSummaryResponse> popular(int limit) {
		List<Long> ids = books.findMostBorrowedSince(Instant.now().minus(30, ChronoUnit.DAYS), Math.max(1, Math.min(limit, 20)));
		Map<Long, Book> byId = books.findAllById(ids).stream().collect(Collectors.toMap(Book::getId, Function.identity()));
		// findAllById does not keep the ranking order
		return ids.stream().map(byId::get).map(BookMapper::toSummary).toList();
	}

	@Transactional(readOnly = true)
	public BookResponse get(Long id, boolean includeInactive) {
		Book book = books.findById(id)
			.filter(found -> includeInactive || found.isActive())
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		return toResponse(book);
	}

	/** @param adminId recorded in the inventory history */
	@Transactional
	public BookResponse create(BookRequest request, Long adminId) {
		int copies = request.totalCopies() == null ? 0 : request.totalCopies();
		BookResponse created = save(new Book(copies), request);
		inventoryEvents.save(new BookInventoryEvent(created.id(), adminId, 0, copies, BookInventoryEvent.Reason.CREATED, Instant.now()));
		return created;
	}

	@Transactional
	public BookResponse update(Long id, BookRequest request) {
		return save(find(id), request);
	}

	/** @param adminId recorded in the inventory history */
	@Transactional
	public BookResponse changeTotalCopies(Long id, int totalCopies, Long adminId) {
		// same per-book lock as the reservation queue
		int before = books.findByIdForUpdate(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND)).getTotalCopies();
		if (books.changeTotalCopies(id, totalCopies) == 0) {
			throw notFoundOr(id, ErrorCode.INVENTORY_BELOW_IN_USE);
		}
		if (before != totalCopies) {
			inventoryEvents.save(new BookInventoryEvent(id, adminId, before, totalCopies, BookInventoryEvent.Reason.ADJUSTED, Instant.now()));
		}
		events.publishEvent(new ShelfCopiesAdded(id));
		return toResponse(find(id));
	}

	/** The admin table: every filter of the catalog plus shown/hidden, with genre names and copy counts. */
	@Transactional(readOnly = true)
	public PageResponse<AdminBookRow> adminSearch(BookFilter filter, Pageable pageable) {
		Page<Book> page = books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), pageable);
		return new PageResponse<>(adminRows(page.getContent()), page.getNumber(), page.getSize(), page.getTotalElements(),
				page.getTotalPages());
	}

	/** Same rows as the admin table, for the CSV export (at most {@value #EXPORT_LIMIT}). */
	@Transactional(readOnly = true)
	public List<AdminBookRow> adminExport(BookFilter filter, Sort sort) {
		return adminRows(books.findAll(BookSpecifications.matching(filter, expandGenres(filter)), PageRequest.of(0, EXPORT_LIMIT, sort))
			.getContent());
	}

	static final int EXPORT_LIMIT = 5000;

	// one query for every genre name on the page
	private List<AdminBookRow> adminRows(List<Book> list) {
		Map<Long, String> names = genreService.findAllById(list.stream().flatMap(b -> b.getGenreIds().stream()).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(GenreResponse::id, GenreResponse::name));
		return list.stream().map(b -> new AdminBookRow(b.getId(), b.getIsbn(), b.getTitle(), b.getAuthor(), b.getCoverUrl(),
				b.getGenreIds().stream().map(names::get).filter(Objects::nonNull).sorted().toList(), b.getTotalCopies(),
				b.getAvailableCopies(), b.getOnHoldCopies(), b.getBorrowedCopies(), b.isActive(), b.getCreatedAt())).toList();
	}

	private Set<Long> expandGenres(BookFilter filter) {
		if (filter.genreIds() == null || filter.genreIds().isEmpty()) {
			return null;
		}
		Set<Long> ids = new HashSet<>();
		for (Long genreId : filter.genreIds()) {
			ids.addAll(genreService.subtreeIds(genreId));
		}
		return ids;
	}

	@Transactional
	public void deactivate(Long id) {
		books.findByIdForUpdate(id);
		if (books.deactivateIfUnused(id) == 0) {
			throw notFoundOr(id, ErrorCode.BOOK_IN_USE);
		}
	}

	@Transactional
	public BookResponse activate(Long id) {
		books.findByIdForUpdate(id);
		if (books.activate(id) == 0) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		events.publishEvent(new ShelfCopiesAdded(id));
		return toResponse(find(id));
	}

	private BookResponse save(Book book, BookRequest request) {
		if (genreService.findAllById(request.genreIds()).size() != request.genreIds().size()) {
			throw new BusinessException(ErrorCode.GENRE_NOT_FOUND);
		}
		book.updateDetails(Isbn.normalize(request.isbn()), request.title(), request.author(), request.publisher(),
				request.publishedYear(), request.language(), request.description(), request.coverUrl(), request.genreIds());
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
		return BookMapper.toResponse(book, genres, books.countWaiting(book.getId()));
	}

}
