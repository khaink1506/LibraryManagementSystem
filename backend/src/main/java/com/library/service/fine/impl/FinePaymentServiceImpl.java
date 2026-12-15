package com.library.service.fine.impl;

import com.library.service.payment.impl.MockGateway;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.request.fine.PayFinesRequest;
import com.library.dto.request.payment.RecordPaymentRequest;
import com.library.dto.response.payment.FinePaymentResponse;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Book;
import com.library.entity.Fine;
import com.library.entity.FinePayment;
import com.library.entity.Loan;
import com.library.enums.FineStatus;
import com.library.enums.PaymentMethod;
import com.library.enums.PaymentStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.fine.FinePaymentRepository;
import com.library.repository.fine.FineRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.user.UserRepository;
import com.library.service.fine.FinePaymentService;
import com.library.util.LibraryTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Readers paying their fines through the simulated gateway (see {@link MockGateway}). */
@Service
public class FinePaymentServiceImpl implements FinePaymentService {

	/** smallest payment, unless less than that is owed */
	static final long MIN_PAYMENT_MINOR = 1_000;

	private final FinePaymentRepository payments;
	private final FineRepository fines;
	private final LoanRepository loans;
	private final BookRepository books;
	private final UserRepository users;
	private final LibraryTime time;
	private final MockGateway gateway;

	public FinePaymentServiceImpl(FinePaymentRepository payments, FineRepository fines, LoanRepository loans, BookRepository books,
			UserRepository users, LibraryTime time, MockGateway gateway) {
		this.payments = payments;
		this.fines = fines;
		this.loans = loans;
		this.books = books;
		this.users = users;
		this.time = time;
		this.gateway = gateway;
	}

	/**
	 * Charges the simulated gateway and applies the amount to the chosen fines, oldest first. A declined payment is
	 * recorded as FAILED (no fine changes) and returned normally, so the reader sees it and can retry.
	 */
	@Transactional
	@Override
	public FinePaymentResponse pay(Long userId, PayFinesRequest request) {
		// user lock: two payments of the same reader (double click) run one after the other, so nothing is paid twice
		users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		List<Fine> owed = fines.findOwedByIds(userId, request.getFineIds());
		long totalOwed = owed.stream().mapToLong(Fine::remainingMinor).sum();
		if (totalOwed == 0) {
			throw new BusinessException(ErrorCode.NOTHING_TO_PAY);
		}
		long amount = request.getAmountMinor();
		long min = Math.min(MIN_PAYMENT_MINOR, totalOwed);
		if (amount < min || amount > totalOwed) {
			throw new BusinessException(ErrorCode.PAYMENT_AMOUNT_INVALID,
					"Số tiền phải từ %,dđ đến %,dđ".formatted(min, totalOwed).replace(',', '.'));
		}

		boolean declined = !gateway.approves(request.getMethod(), request.getCardLast4());
		FinePayment payment = new FinePayment(userId, gateway.newCode("TXN", payments::existsByCode), request.getMethod(), amount,
				declined ? PaymentStatus.FAILED : PaymentStatus.SUCCEEDED,
				request.getMethod() == PaymentMethod.CARD ? request.getCardLast4() : null, time.now());
		if (!declined) {
			long left = amount;
			for (Fine fine : owed) {
				long used = fine.pay(left);
				if (used > 0) {
					payment.addItem(fine.getId(), used);
					left -= used;
				}
			}
		}
		// flush: a concurrent admin waive on the same fine fails here (@Version) instead of being overwritten
		return toResponses(List.of(payments.saveAndFlush(payment))).get(0);
	}

	/**
	 * An admin records money received at the desk for one fine: any amount from 1đ up to what is still owed (part
	 * payments allowed). Same lock as an online payment, so the two can never pay the same fine twice.
	 */
	@Transactional
	@Override
	public void recordAtDesk(Long fineId, RecordPaymentRequest request, Long adminId) {
		Long userId = fines.findUserIdById(fineId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		users.findByIdForUpdate(userId).orElseThrow();
		Fine fine = fines.findById(fineId).orElseThrow();
		if (fine.getStatus() == FineStatus.WAIVED) {
			throw new BusinessException(ErrorCode.FINE_ALREADY_WAIVED);
		}
		if (fine.getStatus() == FineStatus.PAID) {
			throw new BusinessException(ErrorCode.FINE_ALREADY_PAID);
		}
		long remaining = fine.remainingMinor();
		if (request.getAmountMinor() > remaining) {
			throw new BusinessException(ErrorCode.PAYMENT_AMOUNT_INVALID,
					"Số tiền tối đa là %,dđ".formatted(remaining).replace(',', '.'));
		}
		FinePayment payment = FinePayment.atDesk(userId, gateway.newCode("TXN", payments::existsByCode), request.getMethod(),
				request.getAmountMinor(), adminId, request.getNote(), time.now());
		payment.addItem(fineId, fine.pay(request.getAmountMinor()));
		// flush: a concurrent waive of this fine fails here (@Version) instead of being overwritten
		payments.saveAndFlush(payment);
	}

	@Transactional(readOnly = true)
	@Override
	public PageResponse<FinePaymentResponse> history(Long userId, Pageable pageable) {
		Page<FinePayment> page = payments.findByUserId(userId, pageable);
		return new PageResponse<>(toResponses(page.getContent()), page.getNumber(), page.getSize(), page.getTotalElements(),
				page.getTotalPages());
	}

	/** Someone else's receipt looks like a missing one. */
	@Transactional(readOnly = true)
	@Override
	public FinePaymentResponse receipt(Long userId, String code) {
		FinePayment payment = payments.findByCodeAndUserId(code, userId)
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		return toResponses(List.of(payment)).get(0);
	}

	// three batched lookups (fines -> loans -> books) to name the book of every item
	private List<FinePaymentResponse> toResponses(List<FinePayment> list) {
		Set<Long> fineIds = list.stream().flatMap(p -> p.getItems().stream()).map(FinePayment.Item::getFineId).collect(Collectors.toSet());
		Map<Long, Fine> finesById = byId(fines.findAllById(fineIds), Fine::getId);
		Map<Long, Loan> loansById = byId(loans.findAllById(finesById.values().stream().map(Fine::getLoanId).toList()), Loan::getId);
		Map<Long, String> titles = books.findAllById(loansById.values().stream().map(Loan::getBookId).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(Book::getId, Book::getTitle));
		return list.stream().map(payment -> new FinePaymentResponse(payment.getCode(), payment.getMethod(), payment.getAmountMinor(),
				payment.getStatus(), payment.getCardLast4(), payment.getCreatedAt(), payment.getItems().stream().map(item -> {
					Fine fine = finesById.get(item.getFineId());
					String title = titles.get(loansById.get(fine.getLoanId()).getBookId());
					return new FinePaymentResponse.Item(item.getFineId(), title, fine.getOverdueDays(), item.getAmountMinor());
				}).toList())).toList();
	}

	private static <T> Map<Long, T> byId(Collection<T> items, Function<T, Long> id) {
		return items.stream().collect(Collectors.toMap(id, Function.identity()));
	}

}
