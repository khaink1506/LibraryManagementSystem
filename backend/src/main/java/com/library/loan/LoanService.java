package com.library.loan;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.book.Book;
import com.library.book.BookInventoryEvent;
import com.library.book.BookInventoryEventRepository;
import com.library.book.BookRepository;
import com.library.common.LibraryTime;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.fine.FineService;
import com.library.loan.dto.DeskLoanRow;
import com.library.loan.dto.LoanResponse;
import com.library.membership.MembershipService;
import com.library.membership.dto.PlanResponse;
import com.library.reservation.ReservationRepository;
import com.library.reservation.ReservationService;
import com.library.reservation.ReservationStatus;
import com.library.user.User;
import com.library.user.UserMapper;
import com.library.user.UserRepository;
import com.library.user.dto.UserResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lending at the desk, returns and renewals. Same locking discipline as ReservationService: user row before book
 * row, and the loan is read only after its book row is locked.
 */
@Service
public class LoanService {

	private final LoanRepository loans;
	private final BookRepository books;
	private final UserRepository users;
	private final ReservationService reservationService;
	private final ReservationRepository reservations;
	private final MembershipService membershipService;
	private final BorrowingRules borrowingRules;
	private final LibraryTime time;
	private final FineService fineService;
	private final BookInventoryEventRepository inventoryEvents;

	public LoanService(LoanRepository loans, BookRepository books, UserRepository users,
			ReservationService reservationService, ReservationRepository reservations,
			MembershipService membershipService, BorrowingRules borrowingRules, LibraryTime time,
			FineService fineService, BookInventoryEventRepository inventoryEvents) {
		this.fineService = fineService;
		this.inventoryEvents = inventoryEvents;
		this.loans = loans;
		this.books = books;
		this.users = users;
		this.reservationService = reservationService;
		this.reservations = reservations;
		this.membershipService = membershipService;
		this.borrowingRules = borrowingRules;
		this.time = time;
	}

	/**
	 * The librarian hands a copy to the reader: their held copy if they have one, otherwise a copy from the shelf.
	 * Copies held for other readers are never lent.
	 */
	@Transactional
	public LoanResponse checkout(Long userId, Long bookId, Long librarianId) {
		User reader = users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (!reader.isEnabled()) {
			throw new BusinessException(ErrorCode.ACCOUNT_DISABLED);
		}
		Book book = books.findByIdForUpdate(bookId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		borrowingRules.assertNotBorrowing(userId, bookId);
		borrowingRules.assertInGoodStanding(userId);
		PlanResponse plan = membershipService.currentPlan(userId);
		borrowingRules.assertLoanSlotFree(userId, plan);

		Optional<Long> hold = reservationService.claimReadyHold(userId, bookId);
		if (hold.isPresent()) {
			books.lendHeldCopy(bookId);
		}
		else if (books.lendShelfCopy(bookId) == 0) {
			throw new BusinessException(book.isActive() ? ErrorCode.NO_COPIES_AVAILABLE : ErrorCode.BOOK_NOT_AVAILABLE);
		}
		books.incrementLoanCount(bookId);
		LocalDate dueDate = time.today().plusDays(plan.loanPeriodDays());
		Loan loan = loans.save(Loan.issue(userId, bookId, hold.orElse(null), librarianId, time.now(), dueDate));
		return toResponse(loan);
	}

	/**
	 * The returned copy goes to the next reader in the queue, or back on the shelf; a LOST copy is written off the
	 * stock instead. A late return is fined whatever the condition.
	 *
	 * @param condition null means GOOD
	 */
	@Transactional
	public LoanResponse returnLoan(Long loanId, Long librarianId, ReturnCondition condition) {
		Long bookId = loans.findBookIdById(loanId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		int totalBefore = books.findByIdForUpdate(bookId).orElseThrow().getTotalCopies();
		Loan loan = loans.findById(loanId).orElseThrow();
		if (loan.getStatus() == LoanStatus.RETURNED) {
			throw new BusinessException(ErrorCode.LOAN_ALREADY_RETURNED);
		}
		ReturnCondition returnCondition = condition == null ? ReturnCondition.GOOD : condition;
		loan.markReturned(time.now(), librarianId, returnCondition);
		fineService.chargeLateReturn(loan); // same transaction: no late return without its fine
		if (returnCondition == ReturnCondition.LOST) {
			if (books.writeOffLentCopy(bookId) == 0) {
				// an active loan always has a lent-out copy; if not, the counters are broken, so roll the return back
				throw new IllegalStateException("Book " + bookId + " has no lent-out copy to write off");
			}
			inventoryEvents.save(new BookInventoryEvent(bookId, librarianId, totalBefore, totalBefore - 1,
					BookInventoryEvent.Reason.LOST, time.now()));
		}
		else {
			reservationService.passReturnedCopyOn(bookId);
		}
		return toResponse(loan);
	}

	/** The desk's loan list: one page of loans with their reader and fine, in a fixed number of queries. */
	@Transactional(readOnly = true)
	public PageResponse<DeskLoanRow> deskLoans(LoanTab tab, Long userId, String q, LocalDate borrowedFrom, LocalDate borrowedTo,
			Pageable pageable) {
		Page<Loan> page = loans.findAll(LoanSpecifications.matching(tab, userId, q,
				borrowedFrom == null ? null : time.startOf(borrowedFrom),
				borrowedTo == null ? null : time.startOf(borrowedTo.plusDays(1)), time.today()), pageable);
		List<Loan> list = page.getContent();
		Map<Loan, LoanResponse> responses = toResponses(list);
		Map<Long, User> readers = users.findAllById(list.stream().map(Loan::getUserId).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(User::getId, Function.identity()));
		Map<Long, Long> fines = fineService.amountsFor(list);
		return PageResponse.from(page.map(loan -> {
			UserResponse reader = UserMapper.toResponse(readers.get(loan.getUserId()));
			long fine = fines.getOrDefault(loan.getId(), 0L);
			return new DeskLoanRow(responses.get(loan), reader.fullName(), reader.email(), reader.avatarUrl(), fine,
					fine > 0 && loan.getStatus() == LoanStatus.ACTIVE);
		}));
	}

	/**
	 * @param requesterId the member renewing online (must own the loan), or null when a librarian renews at the desk
	 */
	/** Admin "Nhắc trả": only overdue loans, at most once per 24 hours; the reader sees it in their notification bell. */
	@Transactional
	public LoanResponse remind(Long loanId) {
		Loan loan = loans.findById(loanId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (!loan.isOverdueOn(time.today())) {
			throw new BusinessException(ErrorCode.REMINDER_NOT_OVERDUE);
		}
		Instant now = time.now();
		if (loan.getLastRemindedAt() != null && loan.getLastRemindedAt().isAfter(now.minus(Duration.ofHours(24)))) {
			throw new BusinessException(ErrorCode.REMINDED_RECENTLY);
		}
		loan.markReminded(now);
		return toResponse(loan);
	}

	@Transactional
	public LoanResponse renew(Long loanId, Long requesterId) {
		Long userId = loans.findUserIdById(loanId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (requesterId != null && !requesterId.equals(userId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND); // other readers' loans look like missing ones
		}
		PlanResponse plan = membershipService.currentPlan(userId); // locks the user row first
		Long bookId = loans.findBookIdById(loanId).orElseThrow();
		books.findByIdForUpdate(bookId);
		Loan loan = loans.findById(loanId).orElseThrow();

		if (loan.getStatus() != LoanStatus.ACTIVE) {
			throw new BusinessException(ErrorCode.LOAN_ALREADY_RETURNED);
		}
		if (loan.isOverdueOn(time.today())) {
			throw new BusinessException(ErrorCode.RENEWAL_OVERDUE);
		}
		if (loan.getRenewCount() >= plan.maxRenewals()) {
			throw new BusinessException(ErrorCode.RENEWAL_LIMIT_REACHED);
		}
		// fairness: someone is waiting for this book, so it has to come back on time
		if (reservations.existsByBookIdAndStatus(bookId, ReservationStatus.WAITING)) {
			throw new BusinessException(ErrorCode.RENEWAL_BLOCKED_BY_QUEUE);
		}
		loan.renew(plan.loanPeriodDays());
		return toResponse(loan);
	}

	@Transactional(readOnly = true)
	public PageResponse<LoanResponse> myLoans(Long userId, LoanStatus status, Pageable pageable) {
		Page<Loan> page = status == null ? loans.findByUserId(userId, pageable) : loans.findByUserIdAndStatus(userId, status, pageable);
		return PageResponse.from(page.map(toResponses(page.getContent())::get));
	}

	@Transactional(readOnly = true)
	public List<LoanResponse> activeLoans(Long userId) {
		List<Loan> active = loans.findByUserIdAndStatusOrderByDueDateAsc(userId, LoanStatus.ACTIVE);
		Map<Loan, LoanResponse> responses = toResponses(active);
		return active.stream().map(responses::get).toList();
	}

	// two queries for the whole list: the books, and which of them have readers waiting
	private Map<Loan, LoanResponse> toResponses(List<Loan> list) {
		Set<Long> bookIds = list.stream().map(Loan::getBookId).collect(Collectors.toSet());
		Map<Long, Book> byId = books.findAllById(bookIds).stream().collect(Collectors.toMap(Book::getId, Function.identity()));
		Set<Long> queued = bookIds.isEmpty() ? Set.of()
				: new HashSet<>(reservations.findBookIdsWithStatus(bookIds, ReservationStatus.WAITING));
		Map<Loan, LoanResponse> responses = new HashMap<>();
		for (Loan loan : list) {
			responses.put(loan, toResponse(loan, byId.get(loan.getBookId()), queued.contains(loan.getBookId())));
		}
		return responses;
	}

	private LoanResponse toResponse(Loan loan) {
		return toResponse(loan, books.findById(loan.getBookId()).orElse(null),
				reservations.existsByBookIdAndStatus(loan.getBookId(), ReservationStatus.WAITING));
	}

	private LoanResponse toResponse(Loan loan, Book book, boolean queued) {
		return new LoanResponse(loan.getId(), loan.getUserId(), loan.getBookId(), book == null ? null : book.getTitle(),
				book == null ? null : book.getAuthor(), book == null ? null : book.getCoverUrl(), loan.getBorrowedAt(),
				loan.getDueDate(), loan.getReturnedAt(), loan.getRenewCount(), loan.getStatus(), loan.isOverdueOn(time.today()),
				queued, loan.getLastRemindedAt(), loan.getReturnCondition());
	}

}
