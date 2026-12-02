package com.library.payment;

/**
 * How a payment was made. CARD, EWALLET and BANK go through the simulated gateway and are what readers may choose;
 * CASH and TRANSFER are recorded by staff at the desk for fines only (a bank transfer the library confirmed received).
 */
public enum PaymentMethod {

	CARD, EWALLET, BANK, CASH, TRANSFER;

	/** Whether a reader may pay with it online; desk methods would let a reader mark a fine paid without paying. */
	public boolean isOnline() {
		return this == CARD || this == EWALLET || this == BANK;
	}

}
