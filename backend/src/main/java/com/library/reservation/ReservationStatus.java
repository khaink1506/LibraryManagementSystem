package com.library.reservation;

import java.util.List;

public enum ReservationStatus {

	WAITING, READY, FULFILLED, CANCELLED, EXPIRED;

	/** Statuses that still occupy a place in the queue or a copy on the hold shelf. */
	public static final List<ReservationStatus> OPEN = List.of(WAITING, READY);

}
