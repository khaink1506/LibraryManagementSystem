package com.library.service.fine.impl;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import com.library.dto.response.fine.EstimatedFine;
import com.library.dto.response.fine.FineDetail;
import com.library.dto.response.fine.FineResponse;
import com.library.dto.response.fine.FineSummary;
import com.library.dto.response.fine.MyFinesResponse;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Book;
import com.library.entity.Fine;
import com.library.entity.FinePayment;
import com.library.entity.LibraryPolicy;
import com.library.entity.Loan;
import com.library.entity.User;
import com.library.enums.FineStatus;
import com.library.enums.LoanStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.fine.FinePaymentRepository;
import com.library.repository.fine.FineRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.user.UserRepository;
import com.library.service.fine.FineService;
import com.library.service.loan.LoanService;
import com.library.service.policy.PolicyService;
import com.library.util.FineCalculator;
import com.library.util.LibraryTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FineServiceImpl implements FineService {

	private final FineRepository fines;
	private final LoanRepository loans;
	private final BookRepository books;
	private final UserRepository users;
	private final PolicyService policyService;
	private final LibraryTime time;
	private final FinePaymentRepository payments;

	public FineServiceImpl(FineRepository fines, LoanRepository loans, BookRepository books, UserRepository users,
			PolicyService policyService, LibraryTime time, FinePaymentRepository payments) {
		this.payments = payments;
		this.fines = fines;
		this.loans = loans;
		this.books = books;
		this.users = users;
		this.policyService = policyService;
		this.time = time;
	}

	/**
	 * Called by LoanService inside the return transaction, so a late return and its fine are saved together. A loan
	 * can only be returned once (@Version on Loan) and fines.loan_id is UNIQUE, so there is never a second fine: the
	 * row FineAccrualJob kept up to date is brought to the return day.
	 */
	@Transactional
	@Override
	public void chargeLateReturn(Loan loan) {
		applyFine(loan);
	}

	@Transactional(readOnly = true)
	@Override
	public List<Long> overdueLoanIds() {
		return loans.findOverdueIds(time.today());
	}

	@Transactional
	@Override
	public void accrue(Long loanId) {
		Long bookId = loans.findBookIdById(loanId).orElseThrow();
		// the lock returnLoan takes first: a return and this job never write the same fine at once
		books.findByIdForUpdate(bookId);
		Loan loan = loans.findById(loanId).orElseThrow();
		if (loan.isOverdueOn(time.today())) {
			applyFine(loan);
		}
	}

	// the fine owed as of today: created on the first day something is owed, then raised each day until the return
	private void applyFine(Loan loan) {
		long overdueDays = ChronoUnit.DAYS.between(loan.getDueDate(), time.today());
		if (overdueDays <= 0) {
			return;
		}
		LibraryPolicy policy = policyService.current();
		long amount = FineCalculator.amount(overdueDays, policy.getFineGraceDays(), policy.getFinePerDayMinor(),
				policy.getFineCapMinor());
		Optional<Fine> existing = fines.findByLoanId(loan.getId());
		if (existing.isPresent()) {
			existing.get().accrue((int) overdueDays, policy.getFinePerDayMinor(), amount);
		}
		else if (amount > 0) {
			fines.save(Fine.create(loan.getId(), loan.getUserId(), (int) overdueDays, policy.getFinePerDayMinor(), amount,
					time.now()));
		}
	}

	/** Above the threshold the reader must have fines waived before borrowing or reserving again. */
	@Override
	public void assertBelowBlockThreshold(Long userId) {
		if (fines.sumUnpaid(userId) > policyService.current().getBorrowBlockThresholdMinor()) {
			throw new BusinessException(ErrorCode.FINES_BLOCK_BORROWING);
		}
	}

	@Transactional(readOnly = true)
	@Override
	public MyFinesResponse myFines(Long userId) {
		LibraryPolicy policy = policyService.current();
		List<Fine> own = fines.findByUserIdOrderByCreatedAtDesc(userId);
		LocalDate today = time.today();
		List<Loan> overdue = loans.findByUserIdAndStatusOrderByDueDateAsc(userId, LoanStatus.ACTIVE)
			.stream()
			.filter(loan -> loan.isOverdueOn(today))
			.toList();

		Map<Long, Loan> fineLoans = byId(loans.findAllById(own.stream().map(Fine::getLoanId).toList()), Loan::getId);
		Map<Long, String> titles = titles(Stream.concat(fineLoans.values().stream(), overdue.stream())
			.map(Loan::getBookId)
			.collect(Collectors.toSet()));
		User user = users.findById(userId).orElseThrow();

		List<FineResponse> fineResponses = own.stream().map(fine -> {
			Long bookId = fineLoans.get(fine.getLoanId()).getBookId();
			return toResponse(fine, user, bookId, titles.get(bookId));
		}).toList();
		Map<Long, Fine> ownByLoan = byId(own, Fine::getLoanId);
		List<EstimatedFine> estimated = overdue.stream().map(loan -> {
			Long owed = owedIfReturnedToday(loan, ownByLoan.get(loan.getId()), policy, today);
			return owed == null ? null : new EstimatedFine(loan.getId(), loan.getBookId(), titles.get(loan.getBookId()),
					loan.getDueDate(), ChronoUnit.DAYS.between(loan.getDueDate(), today), owed);
		}).filter(Objects::nonNull).toList();
		long unpaid = own.stream().mapToLong(Fine::remainingMinor).sum();
		int unpaidCount = (int) own.stream().filter(f -> f.remainingMinor() > 0).count();
		long paidThisMonth = payments.sumSucceededSince(userId, time.startOfMonth());
		return new MyFinesResponse(fineResponses, estimated, unpaid, unpaidCount, paidThisMonth,
				policy.getBorrowBlockThresholdMinor(), unpaid > policy.getBorrowBlockThresholdMinor());
	}

	@Transactional(readOnly = true)
	/** @param userId one reader's fines (the admin user drawer), or null for everyone */
	@Override
	public PageResponse<FineResponse> list(FineStatus status, Long userId, Pageable pageable) {
		Page<Fine> page;
		if (userId != null) {
			page = status == null ? fines.findByUserId(userId, pageable) : fines.findByUserIdAndStatus(userId, status, pageable);
		}
		else {
			page = status == null ? fines.findAll(pageable) : fines.findByStatus(status, pageable);
		}
		Map<Long, Loan> fineLoans = byId(loans.findAllById(page.map(Fine::getLoanId).toList()), Loan::getId);
		Map<Long, User> owners = byId(users.findAllById(page.map(Fine::getUserId).toSet()), User::getId);
		Map<Long, String> titles = titles(fineLoans.values().stream().map(Loan::getBookId).collect(Collectors.toSet()));
		return PageResponse.from(page.map(fine -> {
			Long bookId = fineLoans.get(fine.getLoanId()).getBookId();
			return toResponse(fine, owners.get(fine.getUserId()), bookId, titles.get(bookId));
		}));
	}

	@Transactional
	@Override
	public FineResponse waive(Long fineId, String reason, Long adminId) {
		Fine fine = fines.findById(fineId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (fine.getStatus() == FineStatus.WAIVED) {
			throw new BusinessException(ErrorCode.FINE_ALREADY_WAIVED);
		}
		if (fine.getStatus() == FineStatus.PAID) {
			throw new BusinessException(ErrorCode.FINE_ALREADY_PAID);
		}
		// a partly paid fine keeps what was paid; only the remainder is waived
		fine.waive(adminId, reason.trim(), time.now());
		fines.flush(); // a concurrent waive fails here (@Version) and becomes 409 CONCURRENT_UPDATE
		Long bookId = loans.findBookIdById(fine.getLoanId()).orElseThrow();
		return toResponse(fine, users.findById(fine.getUserId()).orElseThrow(), bookId,
				books.findById(bookId).map(Book::getTitle).orElse(null));
	}

	@Transactional(readOnly = true)
	@Override
	public FineSummary summary() {
		return new FineSummary(fines.sumRemainingByStatus(FineStatus.UNPAID), fines.countByStatus(FineStatus.UNPAID),
				payments.sumAllSucceededSince(time.startOfMonth()), fines.sumRemainingByStatus(FineStatus.WAIVED),
				fines.countByStatus(FineStatus.WAIVED));
	}

	/** The fine and the successful payments that went to it; desk payments name the admin who recorded them. */
	@Transactional(readOnly = true)
	@Override
	public FineDetail detail(Long fineId) {
		Fine fine = fines.findById(fineId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		Long bookId = loans.findBookIdById(fine.getLoanId()).orElseThrow();
		FineResponse response = toResponse(fine, users.findById(fine.getUserId()).orElseThrow(), bookId,
				books.findById(bookId).map(Book::getTitle).orElse(null));
		List<FinePayment> paid = payments.findSucceededForFine(fineId);
		Map<Long, String> admins = users.findAllById(paid.stream().map(FinePayment::getRecordedBy).filter(Objects::nonNull).toList())
			.stream()
			.collect(Collectors.toMap(User::getId, User::getFullName));
		return new FineDetail(response, paid.stream().map(payment -> new FineDetail.Payment(payment.getCode(), payment.getMethod(),
				payment.getItems().stream().filter(item -> item.getFineId().equals(fineId)).mapToLong(FinePayment.Item::getAmountMinor).sum(),
				payment.getCreatedAt(), admins.get(payment.getRecordedBy()), payment.getNote())).toList());
	}

	/**
	 * loanId -> fine, for the desk's loan list: the stored fine of a returned loan (waived ones left out), or for an
	 * overdue loan still out what its fine would be if returned today (none if waived). Loans with neither are not in
	 * the map.
	 */
	@Transactional(readOnly = true)
	@Override
	public Map<Long, Long> amountsFor(Collection<Loan> list) {
		LibraryPolicy policy = policyService.current();
		LocalDate today = time.today();
		Map<Long, Long> amounts = new HashMap<>();
		Map<Long, Fine> byLoan = byId(fines.findByLoanIdIn(list.stream().map(Loan::getId).toList()), Fine::getLoanId);
		for (Fine fine : byLoan.values()) {
			if (fine.getStatus() != FineStatus.WAIVED) {
				amounts.put(fine.getLoanId(), fine.getAmountMinor());
			}
		}
		for (Loan loan : list) {
			if (loan.isOverdueOn(today)) {
				Long owed = owedIfReturnedToday(loan, byLoan.get(loan.getId()), policy, today);
				if (owed != null) {
					amounts.put(loan.getId(), owed);
				}
			}
		}
		return amounts;
	}

	// what the fine would be if this overdue loan came back today: Fine.accrue never lowers it and never touches a
	// waived one (null = nothing to show)
	static Long owedIfReturnedToday(Loan loan, Fine fine, LibraryPolicy policy, LocalDate today) {
		if (fine != null && fine.getStatus() == FineStatus.WAIVED) {
			return null;
		}
		long amount = FineCalculator.amount(ChronoUnit.DAYS.between(loan.getDueDate(), today), policy.getFineGraceDays(),
				policy.getFinePerDayMinor(), policy.getFineCapMinor());
		return fine == null ? amount : Math.max(fine.getAmountMinor(), amount);
	}

	private Map<Long, String> titles(Collection<Long> bookIds) {
		return books.findAllById(bookIds).stream().collect(Collectors.toMap(Book::getId, Book::getTitle));
	}

	private static <T> Map<Long, T> byId(Collection<T> items, Function<T, Long> id) {
		return items.stream().collect(Collectors.toMap(id, Function.identity()));
	}

	private static FineResponse toResponse(Fine fine, User user, Long bookId, String bookTitle) {
		return new FineResponse(fine.getId(), fine.getLoanId(), fine.getUserId(), user.getFullName(), user.getEmail(),
				bookId, bookTitle, fine.getOverdueDays(), fine.getRatePerDayMinor(), fine.getAmountMinor(), fine.getPaidMinor(),
				fine.getStatus(), fine.getCreatedAt(), fine.getWaivedAt(), fine.getWaiveReason());
	}

}
