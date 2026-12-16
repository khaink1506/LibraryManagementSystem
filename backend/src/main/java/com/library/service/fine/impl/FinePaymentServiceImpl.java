package com.library.service.fine.impl;

import java.security.SecureRandom;
import java.time.format.DateTimeFormatter;

import com.library.dto.request.payment.RecordPaymentRequest;
import com.library.entity.Fine;
import com.library.entity.FinePayment;
import com.library.enums.FineStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.fine.FinePaymentRepository;
import com.library.repository.fine.FineRepository;
import com.library.repository.user.UserRepository;
import com.library.service.fine.FinePaymentService;
import com.library.util.LibraryTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Money for fines received at the desk (cash or a confirmed transfer). */
@Service
public class FinePaymentServiceImpl implements FinePaymentService {

	private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I lookalikes

	private final FinePaymentRepository payments;
	private final FineRepository fines;
	private final UserRepository users;
	private final LibraryTime time;
	private final SecureRandom random = new SecureRandom();

	public FinePaymentServiceImpl(FinePaymentRepository payments, FineRepository fines, UserRepository users, LibraryTime time) {
		this.payments = payments;
		this.fines = fines;
		this.users = users;
		this.time = time;
	}

	/**
	 * An admin records money received at the desk for one fine: any amount from 1đ up to what is still owed (part
	 * payments allowed). The reader row is locked, so two desk payments can never pay the same fine twice.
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
		FinePayment payment = FinePayment.atDesk(userId, newCode(), request.getMethod(), request.getAmountMinor(), adminId,
				request.getNote(), time.now());
		payment.addItem(fineId, fine.pay(request.getAmountMinor()));
		// flush: a concurrent waive of this fine fails here (@Version) instead of being overwritten
		payments.saveAndFlush(payment);
	}

	// TXN-20261215-AB12CD: the same receipt code format as before; retried in the rare case it is already taken
	private String newCode() {
		String code;
		do {
			StringBuilder suffix = new StringBuilder();
			for (int i = 0; i < 6; i++) {
				suffix.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
			}
			code = "TXN-" + time.today().format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + suffix;
		}
		while (payments.existsByCode(code));
		return code;
	}

}
