package com.library.enums;

/**
 * UNPAID: something is still owed (possibly partly paid, see Fine.paidMinor). PAID: fully paid by the reader.
 * WAIVED: an admin cancelled what was still owed.
 */
public enum FineStatus {
	UNPAID, PAID, WAIVED
}
