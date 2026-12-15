package com.library.service.loan.impl;

import com.library.service.book.impl.ShelfCopiesAdded;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.response.loan.DeskReservationEntry;
import com.library.dto.response.loan.DeskReservationGroup;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.loan.PickupResponse;
import com.library.dto.response.loan.ReservationResponse;
import com.library.dto.response.user.UserResponse;
import com.library.entity.Book;
import com.library.entity.Reservation;
import com.library.entity.User;
import com.library.enums.DeskReservationFilter;
import com.library.enums.ReservationStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.loan.ReservationRepository;
import com.library.repository.user.UserRepository;
import com.library.service.membership.MembershipService;
import com.library.service.policy.PolicyService;
import com.library.service.loan.ReservationService;
import com.library.util.LibraryTime;
import org.modelmapper.ModelMapper;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The hold queue. Invariant kept by every method here: while anyone is WAITING for a book, none of its copies is on
 * the shelf (available = 0), because every copy that becomes free is offered to the head of the queue first.
 *
 * Locking discipline: every write locks the book row first (then reads the reservation), so all queue changes of one
 * book run one after the other. reserve() also locks the user row, always before the book row, so locks are taken in
 * one global order (user -> book) and cannot deadlock.
 *
 * Bulk stock UPDATEs clear the persistence context, so a reservation that is changed after one is loaded after it.
 */
@Service
public class ReservationServiceImpl implements ReservationService {

	private final ModelMapper modelMapper;

	private final ReservationRepository reservations;
	private final BookRepository books;
	private final UserRepository users;
	private final MembershipService membershipService;
	private final PolicyService policyService;
	private final BorrowingRules borrowingRules;
	private final LibraryTime time;

	public ReservationServiceImpl(ReservationRepository reservations, BookRepository books, UserRepository users,
			MembershipService membershipService, PolicyService policyService, BorrowingRules borrowingRules,
			LibraryTime time, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.reservations = reservations;
		this.books = books;
		this.users = users;
		this.membershipService = membershipService;
		this.policyService = policyService;
		this.borrowingRules = borrowingRules;
		this.time = time;
	}

	@Transactional
	@Override
	public ReservationResponse reserve(Long userId, Long bookId) {
		// user lock: two concurrent requests of one user cannot both pass the per-plan limit check
		users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		books.findByIdForUpdate(bookId)
			.filter(Book::isActive)
			.orElseThrow(() -> new BusinessException(ErrorCode.BOOK_NOT_AVAILABLE));
		if (reservations.existsByUserIdAndBookIdAndStatusIn(userId, bookId, ReservationStatus.OPEN)) {
			throw new BusinessException(ErrorCode.ALREADY_RESERVED);
		}
		borrowingRules.assertNotBorrowing(userId, bookId);
		borrowingRules.assertInGoodStanding(userId);
		int limit = membershipService.currentPlan(userId).getMaxActiveReservations();
		if (reservations.countByUserIdAndStatusIn(userId, ReservationStatus.OPEN) >= limit) {
			throw new BusinessException(ErrorCode.RESERVATION_LIMIT_REACHED);
		}
		Instant now = time.now();
		Reservation reservation = Reservation.waiting(userId, bookId, now, reservations.maxQueueRank(bookId) + 1);
		// a free copy is only taken when nobody is ahead (the queue check is redundant with the invariant, on purpose)
		boolean queueEmpty = !reservations.existsByBookIdAndStatus(bookId, ReservationStatus.WAITING);
		if (queueEmpty && books.holdCopy(bookId) == 1) {
			reservation.markReady(now, policyService.holdPeriodDays());
		}
		return toResponse(reservations.save(reservation));
	}

	@Transactional
	@Override
	public ReservationResponse cancel(Long userId, Long reservationId) {
		Reservation reservation = lockBookAndLoad(reservationId);
		// someone else's reservation looks exactly like a missing one: ids of other readers are not confirmed
		if (!reservation.getUserId().equals(userId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		return cancelLoaded(reservation);
	}

	/** The desk cancels any reader's open reservation; a held copy goes to the next reader, as when the reader cancels. */
	@Transactional
	@Override
	public ReservationResponse cancelAtDesk(Long reservationId) {
		return cancelLoaded(lockBookAndLoad(reservationId));
	}

	/** Moves a WAITING reader one place towards the head (up) or the tail of the book's queue. */
	@Transactional
	@Override
	public void move(Long reservationId, boolean up) {
		Reservation reservation = lockBookAndLoad(reservationId);
		if (reservation.getStatus() != ReservationStatus.WAITING) {
			throw new BusinessException(ErrorCode.RESERVATION_NOT_WAITING);
		}
		Long bookId = reservation.getBookId();
		long rank = reservation.getQueueRank();
		Optional<Reservation> neighbour = up
				? reservations.findFirstByBookIdAndStatusAndQueueRankLessThanOrderByQueueRankDesc(bookId, ReservationStatus.WAITING, rank)
				: reservations.findFirstByBookIdAndStatusAndQueueRankGreaterThanOrderByQueueRankAsc(bookId, ReservationStatus.WAITING, rank);
		reservation.swapRankWith(neighbour.orElseThrow(() -> new BusinessException(ErrorCode.RESERVATION_AT_QUEUE_EDGE)));
	}

	/** Desk "Nhắc nhận sách": only for a copy being held, at most once per 24 hours; the reader sees it in the bell. */
	@Transactional
	@Override
	public ReservationResponse remind(Long reservationId) {
		Reservation reservation = lockBookAndLoad(reservationId);
		if (reservation.getStatus() != ReservationStatus.READY) {
			throw new BusinessException(ErrorCode.HOLD_REMINDER_NOT_READY);
		}
		Instant now = time.now();
		if (reservation.getLastRemindedAt() != null && reservation.getLastRemindedAt().isAfter(now.minus(Duration.ofHours(24)))) {
			throw new BusinessException(ErrorCode.HOLD_REMINDED_RECENTLY);
		}
		reservation.markReminded(now);
		return toResponse(reservation);
	}

	/**
	 * The desk list: one page of books (by title) with their reservations in the filter, in a fixed number of queries.
	 *
	 * @param q part of the title or author, or null
	 */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<DeskReservationGroup> deskQueues(DeskReservationFilter filter, String q, Pageable pageable) {
		List<ReservationStatus> statuses = filter.statuses();
		String pattern = q == null || q.isBlank() ? null : "%" + escapeLike(q.strip()) + "%";
		Page<Long> bookIds = reservations.findBookIdsForDesk(statuses, pattern, pageable);
		List<Long> ids = bookIds.getContent();
		if (ids.isEmpty()) {
			return PageResponse.from(bookIds.map(id -> (DeskReservationGroup) null)); // empty page, nothing to map
		}
		Map<Long, Book> byId = books.findAllById(ids).stream().collect(Collectors.toMap(Book::getId, Function.identity()));
		Map<Long, List<Reservation>> entriesByBook = reservations.findByBookIdInAndStatusIn(ids, statuses)
			.stream()
			.collect(Collectors.groupingBy(Reservation::getBookId));
		Map<Long, User> readers = users.findAllById(entriesByBook.values().stream().flatMap(List::stream).map(Reservation::getUserId)
			.collect(Collectors.toSet())).stream().collect(Collectors.toMap(User::getId, Function.identity()));
		Map<Long, Map<ReservationStatus, Long>> counts = new HashMap<>();
		for (Object[] row : reservations.countOpenByBook(ids)) {
			counts.computeIfAbsent((Long) row[0], key -> new EnumMap<>(ReservationStatus.class)).put((ReservationStatus) row[1], (Long) row[2]);
		}
		return PageResponse.from(bookIds.map(bookId -> {
			Book book = byId.get(bookId);
			Map<ReservationStatus, Long> open = counts.getOrDefault(bookId, Map.of());
			return new DeskReservationGroup(bookId, book.getTitle(), book.getAuthor(), book.getCoverUrl(), book.getTotalCopies(),
					book.getAvailableCopies(), book.getOnHoldCopies(), open.getOrDefault(ReservationStatus.WAITING, 0L).intValue(),
					open.getOrDefault(ReservationStatus.READY, 0L).intValue(), deskEntries(entriesByBook.get(bookId), readers));
		}));
	}

	// READY first, then the WAITING queue by rank (numbered; every WAITING row of the book is here when the filter
	// includes WAITING), then closed ones newest first
	private List<DeskReservationEntry> deskEntries(List<Reservation> list, Map<Long, User> readers) {
		Comparator<Reservation> order = Comparator.comparingInt((Reservation r) -> switch (r.getStatus()) {
			case READY -> 0;
			case WAITING -> 1;
			default -> 2;
		})
			.thenComparing(r -> r.getStatus() == ReservationStatus.WAITING ? r.getQueueRank() : 0L)
			.thenComparing(Reservation::getClosedAt, Comparator.nullsLast(Comparator.reverseOrder()));
		List<DeskReservationEntry> entries = new ArrayList<>();
		int position = 0;
		for (Reservation r : list.stream().sorted(order).toList()) {
			UserResponse reader = modelMapper.map(readers.get(r.getUserId()), UserResponse.class);
			entries.add(new DeskReservationEntry(r.getId(), r.getUserId(), reader.getFullName(), reader.getEmail(), reader.getAvatarUrl(),
					r.getStatus(), r.getStatus() == ReservationStatus.WAITING ? ++position : null, r.getQueuedAt(), r.getReadyAt(),
					r.getHoldExpiresAt(), r.getClosedAt(), r.getLastRemindedAt()));
		}
		return entries;
	}

	// % and _ typed by the user are matched literally
	private static String escapeLike(String text) {
		return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

	private ReservationResponse cancelLoaded(Reservation reservation) {
		if (!reservation.isOpen()) {
			throw new BusinessException(ErrorCode.RESERVATION_NOT_OPEN);
		}
		boolean wasHoldingCopy = reservation.getStatus() == ReservationStatus.READY;
		Instant now = time.now();
		reservation.cancel(now);
		if (wasHoldingCopy) {
			passHeldCopyOn(reservation.getBookId(), now);
		}
		return toResponse(reservation);
	}

	/** Called by the scheduled job, one reservation per transaction. Does nothing if it was already handled. */
	@Transactional
	@Override
	public void expireHold(Long reservationId) {
		Reservation reservation = lockBookAndLoad(reservationId);
		Instant now = time.now();
		if (reservation.isHoldExpiredAt(now)) {
			reservation.expire(now);
			passHeldCopyOn(reservation.getBookId(), now);
		}
	}

	@Transactional(readOnly = true)
	@Override
	public List<Long> expiredHoldIds() {
		return reservations.findExpiredHoldIds(time.now());
	}

	/**
	 * The reader collects their held copy at the desk: the hold becomes FULFILLED. Caller holds the book row lock and
	 * moves the copy from hold to borrowed.
	 *
	 * @return the fulfilled reservation's id, or empty if this reader has no copy waiting for them
	 */
	@Override
	public Optional<Long> claimReadyHold(Long userId, Long bookId) {
		Optional<Reservation> ready = reservations.findByUserIdAndBookIdAndStatus(userId, bookId, ReservationStatus.READY);
		ready.ifPresent(reservation -> reservation.fulfil(time.now()));
		return ready.map(Reservation::getId);
	}

	/** A returned copy: the next reader in line gets it on hold, otherwise it goes on the shelf. Caller holds the book lock. */
	@Override
	public void passReturnedCopyOn(Long bookId) {
		if (reservations.existsByBookIdAndStatus(bookId, ReservationStatus.WAITING)) {
			books.holdReturnedCopy(bookId);
			nextInLine(bookId).markReady(time.now(), policyService.holdPeriodDays());
		}
		else {
			books.shelveReturnedCopy(bookId);
		}
	}

	/** Runs inside the publisher's transaction, which already holds the book row lock. */
	@EventListener
	public void onShelfCopiesAdded(ShelfCopiesAdded event) {
		Instant now = time.now();
		int holdDays = policyService.holdPeriodDays();
		// keep moving shelf copies to the queue until one of the two runs out
		while (reservations.existsByBookIdAndStatus(event.getBookId(), ReservationStatus.WAITING) && books.holdCopy(event.getBookId()) == 1) {
			nextInLine(event.getBookId()).markReady(now, holdDays);
			reservations.flush();
		}
	}

	@Transactional(readOnly = true)
	@Override
	public PageResponse<ReservationResponse> myReservations(Long userId, Pageable pageable) {
		Page<Reservation> page = reservations.findByUserId(userId, pageable);
		Map<Long, Book> byId = booksOf(page.getContent());
		return PageResponse.from(page.map(reservation -> toResponse(reservation, byId.get(reservation.getBookId()))));
	}

	@Transactional(readOnly = true)
	@Override
	public List<ReservationResponse> openReservations(Long userId) {
		List<Reservation> open = reservations.findByUserIdAndStatusInOrderByQueuedAtAsc(userId, ReservationStatus.OPEN);
		Map<Long, Book> byId = booksOf(open);
		return open.stream().map(reservation -> toResponse(reservation, byId.get(reservation.getBookId()))).toList();
	}

	/** The hold shelf at the desk: copies set aside and not yet collected. */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<PickupResponse> readyHolds(Pageable pageable) {
		Page<Reservation> page = reservations.findByStatus(ReservationStatus.READY, pageable);
		Map<Long, Book> byId = booksOf(page.getContent());
		Map<Long, User> readers = users.findAllById(page.map(Reservation::getUserId).toSet())
			.stream()
			.collect(Collectors.toMap(User::getId, Function.identity()));
		return PageResponse.from(page.map(reservation -> {
			User reader = readers.get(reservation.getUserId());
			return new PickupResponse(reservation.getId(), reader.getId(), reader.getFullName(), reader.getEmail(),
					reservation.getBookId(), byId.get(reservation.getBookId()).getTitle(), reservation.getHoldExpiresAt());
		}));
	}

	/** A held copy was released: the next reader in line gets it, otherwise it goes back on the shelf. */
	private void passHeldCopyOn(Long bookId, Instant now) {
		reservations.findFirstByBookIdAndStatusOrderByQueueRankAsc(bookId, ReservationStatus.WAITING)
			.ifPresentOrElse(next -> next.markReady(now, policyService.holdPeriodDays()), () -> books.returnHeldCopyToShelf(bookId));
	}

	private Reservation nextInLine(Long bookId) {
		return reservations.findFirstByBookIdAndStatusOrderByQueueRankAsc(bookId, ReservationStatus.WAITING).orElseThrow();
	}

	// lock first, load second: the reservation read after the lock is the latest committed state
	private Reservation lockBookAndLoad(Long reservationId) {
		Long bookId = reservations.findBookIdById(reservationId)
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		books.findByIdForUpdate(bookId);
		return reservations.findById(reservationId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	// one query for all books instead of one per row
	private Map<Long, Book> booksOf(List<Reservation> list) {
		return books.findAllById(list.stream().map(Reservation::getBookId).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(Book::getId, Function.identity()));
	}

	private ReservationResponse toResponse(Reservation reservation) {
		return toResponse(reservation, books.findById(reservation.getBookId()).orElse(null));
	}

	// shortcut: two COUNT queries per WAITING row; fine for one reader's few reservations, batch them if a list grows large
	private ReservationResponse toResponse(Reservation reservation, Book book) {
		boolean waiting = reservation.getStatus() == ReservationStatus.WAITING;
		Integer position = waiting
				? (int) reservations.countAhead(reservation.getBookId(), reservation.getQueueRank()) + 1
				: null;
		Integer queueLength = waiting ? (int) reservations.countByBookIdAndStatus(reservation.getBookId(), ReservationStatus.WAITING) : null;
		return new ReservationResponse(reservation.getId(), reservation.getBookId(), book == null ? null : book.getTitle(),
				book == null ? null : book.getAuthor(), book == null ? null : book.getCoverUrl(), reservation.getStatus(), position,
				queueLength, reservation.getQueuedAt(), reservation.getReadyAt(), reservation.getHoldExpiresAt(),
				reservation.getClosedAt(), reservation.getLastRemindedAt());
	}

}
