package com.library.reservation.dto;

import java.time.Instant;

/**
 * A copy waiting on the hold shelf for a reader to collect it at the desk.
 */
public record PickupResponse(Long reservationId, Long userId, String userFullName, String userEmail, Long bookId,
		String bookTitle, Instant holdExpiresAt) {
}
