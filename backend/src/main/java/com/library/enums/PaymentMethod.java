package com.library.enums;

/**
 * How a fine payment was made. Staff record CASH and TRANSFER at the desk (a bank transfer the library confirmed
 * received); CARD, EWALLET and BANK only appear on payments made online before online payment was removed.
 */
public enum PaymentMethod {

	CARD, EWALLET, BANK, CASH, TRANSFER;

	/** The old online methods: never accepted for a payment recorded at the desk. */
	public boolean isOnline() {
		return this == CARD || this == EWALLET || this == BANK;
	}

}
