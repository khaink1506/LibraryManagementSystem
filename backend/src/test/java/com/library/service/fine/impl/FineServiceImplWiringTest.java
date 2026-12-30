package com.library.service.fine.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.library.dto.response.fine.EstimatedFine;
import com.library.dto.response.fine.MyFinesResponse;
import com.library.entity.Book;
import com.library.entity.Fine;
import com.library.entity.LibraryPolicy;
import com.library.entity.Loan;
import com.library.entity.User;
import com.library.enums.LoanStatus;
import com.library.enums.ReturnCondition;
import com.library.repository.book.BookRepository;
import com.library.repository.fine.FinePaymentRepository;
import com.library.repository.fine.FineRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.user.UserRepository;
import com.library.service.policy.PolicyService;
import com.library.util.LibraryTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

/** amountsFor / myFines with mocked repositories: no Spring context, no database. */
class FineServiceImplWiringTest {

	private static final LocalDate TODAY = LocalDate.of(2026, 1, 10);
	private static final long USER = 7L;

	private final FineRepository fines = mock(FineRepository.class);
	private final LoanRepository loans = mock(LoanRepository.class);
	private final BookRepository books = mock(BookRepository.class);
	private final UserRepository users = mock(UserRepository.class);
	private final PolicyService policyService = mock(PolicyService.class);
	private final LibraryTime time = mock(LibraryTime.class);
	private final FinePaymentRepository payments = mock(FinePaymentRepository.class);
	private final FineServiceImpl service = new FineServiceImpl(fines, loans, books, users, policyService, time, payments);

	@BeforeEach
	void setUp() {
		when(time.today()).thenReturn(TODAY);
		when(time.now()).thenReturn(Instant.EPOCH);
		when(time.startOfMonth()).thenReturn(Instant.EPOCH);
		policy(5_000, 0, 100_000);
	}

	// ---------- amountsFor ----------

	@Test
	void amountsForEveryKindOfLoan() {
		Loan noFine = loan(1, 3);
		Loan waived = loan(2, 3);
		Loan lowered = loan(3, 3);
		Loan paid = loan(4, 3);
		Loan dueToday = loan(5, 0);
		Loan notDue = loan(6, -2);
		Loan renewedWithFine = loan(7, -5);
		Loan returned = returned(loan(8, 3));
		Loan returnedWaived = returned(loan(9, 3));
		Loan returnedNoFine = returned(loan(10, 3));
		List<Loan> list = List.of(noFine, waived, lowered, paid, dueToday, notDue, renewedWithFine, returned,
				returnedWaived, returnedNoFine);
		Fine paidFine = fine(4, 20_000);
		paidFine.pay(20_000);
		when(fines.findByLoanIdIn(any())).thenReturn(List.of(waived(fine(2, 30_000)), fine(3, 30_000), paidFine,
				fine(7, 8_000), fine(8, 40_000), waived(fine(9, 40_000))));

		Map<Long, Long> amounts = service.amountsFor(list);

		assertEquals(Map.of(1L, 15_000L, 3L, 30_000L, 4L, 20_000L, 7L, 8_000L, 8L, 40_000L), amounts);
		// one query for all the loans, nothing per loan
		verify(fines, times(1)).findByLoanIdIn(List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L, 10L));
		verifyNoMoreInteractions(fines);
		verifyNoInteractions(loans, books, users, payments);
	}

	@Test
	void amountsForOverdueWithinGraceIsZeroAndEmptyListIsEmpty() {
		policy(5_000, 5, 100_000);
		when(fines.findByLoanIdIn(any())).thenReturn(List.of());

		assertEquals(Map.of(1L, 0L), service.amountsFor(List.of(loan(1, 3))));
		assertEquals(Map.of(), service.amountsFor(List.of()));
	}

	@Test
	void amountsForPropagatesRepositoryFailure() {
		when(fines.findByLoanIdIn(any())).thenThrow(new IllegalStateException("db down"));

		assertThrows(IllegalStateException.class, () -> service.amountsFor(List.of(loan(1, 3))));
	}

	// ---------- myFines ----------

	@Test
	void myFinesEstimatesFollowTheStoredFine() {
		Loan noFine = loan(1, 3);
		Loan waived = loan(2, 3);
		Loan lowered = loan(3, 3);
		Loan partlyPaid = loan(4, 3);
		Loan notDue = loan(5, 0);
		Fine partly = fine(4, 30_000);
		partly.pay(10_000);
		reader(List.of(noFine, waived, lowered, partlyPaid, notDue), waived(fine(2, 30_000)), fine(3, 30_000), partly);

		MyFinesResponse response = service.myFines(USER);

		assertEquals(List.of(1L, 3L, 4L), response.getEstimated().stream().map(EstimatedFine::getLoanId).toList());
		// the estimate is the whole fine, not what is still owed
		assertEquals(List.of(15_000L, 30_000L, 30_000L),
				response.getEstimated().stream().map(EstimatedFine::getAmountMinor).toList());
		assertEquals(3, response.getEstimated().get(0).getOverdueDays());
		assertEquals("Book 1", response.getEstimated().get(0).getBookTitle());
		// the waived fine is still listed as a fine, it just has no estimate
		assertEquals(3, response.getFines().size());
		assertEquals(50_000L, response.getUnpaidTotalMinor());
		verify(fines, times(1)).findByUserIdOrderByCreatedAtDesc(USER);
		verifyNoMoreInteractions(fines);
	}

	@Test
	void myFinesWithNothingIsEmpty() {
		reader(List.of());

		MyFinesResponse response = service.myFines(USER);

		assertEquals(List.of(), response.getEstimated());
		assertEquals(List.of(), response.getFines());
	}

	@Test
	void myFinesUnknownUserFails() {
		reader(List.of(loan(1, 3)));
		when(users.findById(USER)).thenReturn(Optional.empty());

		assertThrows(java.util.NoSuchElementException.class, () -> service.myFines(USER));
	}

	// ---------- estimate == what the return records ----------

	@Test
	void estimateEqualsTheFineLeftByTheReturn() {
		for (int late : new int[] { 0, 1, 3, 30 }) {
			for (int grace : new int[] { 0, 3, 40 }) {
				for (long cap : new long[] { 0, 10_000, 100_000 }) {
					for (long recorded : new long[] { 0, 8_000, 50_000 }) {
						String label = "late=" + late + " grace=" + grace + " cap=" + cap + " recorded=" + recorded;
						policy(5_000, grace, cap);
						Loan loan = loan(1, late);
						Fine existing = recorded == 0 ? null : fine(1, recorded);
						when(fines.findByLoanId(1L)).thenReturn(Optional.ofNullable(existing));
						when(fines.findByLoanIdIn(any())).thenReturn(existing == null ? List.of() : List.of(existing));
						// a loan that is not late shows only what is already recorded
						Long shown = service.amountsFor(List.of(loan)).getOrDefault(1L, 0L);

						org.mockito.Mockito.clearInvocations(fines);
						service.chargeLateReturn(loan);

						long left = existing == null ? 0 : existing.getAmountMinor();
						if (existing == null) {
							ArgumentCaptor<Fine> saved = ArgumentCaptor.forClass(Fine.class);
							verify(fines, org.mockito.Mockito.atMost(1)).save(saved.capture());
							left = saved.getAllValues().isEmpty() ? 0 : saved.getValue().getAmountMinor();
						}
						assertEquals(left, shown, label);
					}
				}
			}
		}
	}

	// ---------- midnight, library time ----------

	@Test
	void overdueStartsTheDayAfterTheDueDate() {
		Loan due = Loan.issue(USER, 1L, 1L, Instant.EPOCH, TODAY);
		LibraryPolicy policy = policyService.current();

		assertEquals(0L, FineServiceImpl.owedIfReturnedToday(due, null, policy, TODAY));
		assertEquals(5_000L, FineServiceImpl.owedIfReturnedToday(due, null, policy, TODAY.plusDays(1)));
		// a due date in the future never produces a negative amount
		assertEquals(0L, FineServiceImpl.owedIfReturnedToday(due, null, policy, TODAY.minusDays(9)));
		assertNull(FineServiceImpl.owedIfReturnedToday(due, waived(fine(1, 1)), policy, TODAY));
	}

	@Test
	void vietnamMidnightIsSeventeenUtcAndTodayFollowsTheConfiguredZone() {
		assertEquals(Instant.parse("2026-01-09T17:00:00Z"),
				new LibraryTime(ZoneId.of("Asia/Ho_Chi_Minh")).startOf(TODAY));
		// 25 hours apart: always two different dates, whatever the machine's zone is
		assertNotEquals(new LibraryTime(ZoneId.of("Pacific/Kiritimati")).today(),
				new LibraryTime(ZoneId.of("Pacific/Pago_Pago")).today());
	}

	// ---------- fixtures ----------

	private void reader(List<Loan> active, Fine... own) {
		when(fines.findByUserIdOrderByCreatedAtDesc(USER)).thenReturn(List.of(own));
		when(loans.findByUserIdAndStatusOrderByDueDateAsc(USER, LoanStatus.ACTIVE)).thenReturn(active);
		when(loans.findAllById(any())).thenReturn(active);
		List<Book> titles = active.stream().map(loan -> {
			Book book = mock(Book.class);
			when(book.getId()).thenReturn(loan.getBookId());
			when(book.getTitle()).thenReturn("Book " + loan.getBookId());
			return book;
		}).toList();
		when(books.findAllById(any())).thenReturn(titles);
		User user = mock(User.class);
		when(users.findById(USER)).thenReturn(Optional.of(user));
	}

	private void policy(long perDay, int graceDays, long cap) {
		LibraryPolicy policy = new LibraryPolicy() {
		};
		policy.update(perDay, graceDays, cap, 0, 1L);
		when(policyService.current()).thenReturn(policy);
	}

	// loan id == book id; daysLate < 0 means due in the future
	private static Loan loan(long id, int daysLate) {
		Loan loan = Loan.issue(USER, id, 1L, Instant.EPOCH, TODAY.minusDays(daysLate));
		ReflectionTestUtils.setField(loan, "id", id);
		return loan;
	}

	private static Loan returned(Loan loan) {
		loan.markReturned(Instant.EPOCH, 1L, ReturnCondition.GOOD);
		return loan;
	}

	private static Fine fine(long loanId, long amount) {
		return Fine.create(loanId, USER, 1, 5_000, amount, Instant.EPOCH);
	}

	private static Fine waived(Fine fine) {
		fine.waive(1L, "test", Instant.EPOCH);
		return fine;
	}

}
