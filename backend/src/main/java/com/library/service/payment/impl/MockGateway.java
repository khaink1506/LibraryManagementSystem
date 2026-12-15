package com.library.service.payment.impl;

import java.security.SecureRandom;
import java.time.format.DateTimeFormatter;
import java.util.function.Predicate;

import com.library.enums.PaymentMethod;
import com.library.util.LibraryTime;
import org.springframework.stereotype.Component;

/**
 * The SIMULATED payment gateway shared by fine payments and plan purchases: no money moves and no card data is kept
 * (only the last 4 digits reach the server). A card ending in {@value #DECLINED_CARD_LAST4} is always declined, so
 * the failure screens can be tried; e-wallet and bank transfers always succeed.
 */
@Component
public class MockGateway {

	static final String DECLINED_CARD_LAST4 = "0002";

	private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I lookalikes

	private final SecureRandom random = new SecureRandom();
	private final LibraryTime time;

	public MockGateway(LibraryTime time) {
		this.time = time;
	}

	public boolean approves(PaymentMethod method, String cardLast4) {
		return !(method == PaymentMethod.CARD && DECLINED_CARD_LAST4.equals(cardLast4));
	}

	/** e.g. TXN-20261127-8F3K2Q; {@code taken} tells whether a code already exists in the caller's table. */
	public String newCode(String prefix, Predicate<String> taken) {
		String code;
		do {
			StringBuilder suffix = new StringBuilder();
			for (int i = 0; i < 6; i++) {
				suffix.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
			}
			code = prefix + "-" + time.today().format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + suffix;
		}
		while (taken.test(code));
		return code;
	}

}
