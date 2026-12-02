package com.library.book;

import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;

/**
 * ISBNs are stored in one canonical form (13 digits) so that the ISBN-10 and ISBN-13 of the same book collide on UNIQUE.
 */
public final class Isbn {

	private Isbn() {
	}

	/** @return the ISBN-13, or null when the input is blank (ISBN is optional) */
	public static String normalize(String raw) {
		if (raw == null || raw.isBlank()) {
			return null;
		}
		String isbn = raw.replaceAll("[\\s-]", "").toUpperCase();
		if (isbn.matches("\\d{9}[\\dX]") && isValidIsbn10(isbn)) {
			String withoutCheck = "978" + isbn.substring(0, 9);
			return withoutCheck + isbn13CheckDigit(withoutCheck);
		}
		if (isbn.matches("97[89]\\d{10}") && isbn13CheckDigit(isbn.substring(0, 12)) == isbn.charAt(12) - '0') {
			return isbn;
		}
		throw new BusinessException(ErrorCode.INVALID_ISBN);
	}

	// weights 10..1; the last character may be X (= 10)
	private static boolean isValidIsbn10(String isbn) {
		int sum = 0;
		for (int i = 0; i < 10; i++) {
			int digit = isbn.charAt(i) == 'X' ? 10 : isbn.charAt(i) - '0';
			if (digit == 10 && i < 9) {
				return false;
			}
			sum += digit * (10 - i);
		}
		return sum % 11 == 0;
	}

	// weights alternate 1, 3 over the first 12 digits
	private static int isbn13CheckDigit(String first12) {
		int sum = 0;
		for (int i = 0; i < 12; i++) {
			sum += (first12.charAt(i) - '0') * (i % 2 == 0 ? 1 : 3);
		}
		return (10 - sum % 10) % 10;
	}

}
