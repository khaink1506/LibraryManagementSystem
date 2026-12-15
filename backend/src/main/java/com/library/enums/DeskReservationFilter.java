package com.library.enums;

import java.util.Arrays;
import java.util.List;

/** The desk reservation list's status filter: one status, the open ones (default), or all. */
public enum DeskReservationFilter {

	OPEN, ALL, WAITING, READY, FULFILLED, CANCELLED, EXPIRED;

	public List<ReservationStatus> statuses() {
		return switch (this) {
			case OPEN -> ReservationStatus.OPEN;
			case ALL -> Arrays.asList(ReservationStatus.values());
			default -> List.of(ReservationStatus.valueOf(name()));
		};
	}

}
