package com.library.reservation.dto;

import java.time.Instant;

import com.library.reservation.ReservationStatus;

/**
 * @param queuePosition 1 = next in line; only set while WAITING
 * @param queueLength readers waiting for this book in total (this one included); only set while WAITING
 * @param lastRemindedAt last "Nhắc nhận sách" from the desk, null if never
 */
public record ReservationResponse(Long id, Long bookId, String bookTitle, String bookAuthor, String bookCoverUrl,
		ReservationStatus status, Integer queuePosition, Integer queueLength, Instant queuedAt, Instant readyAt,
		Instant holdExpiresAt, Instant closedAt, Instant lastRemindedAt) {
}
