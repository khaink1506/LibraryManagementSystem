package com.library.reservation.dto;

import java.time.Instant;

import com.library.reservation.ReservationStatus;

/**
 * One reservation in a book's group on the desk page.
 *
 * @param position 1 = next in line; only set while WAITING
 */
public record DeskReservationEntry(Long id, Long userId, String memberName, String memberEmail, String memberAvatarUrl,
		ReservationStatus status, Integer position, Instant queuedAt, Instant readyAt, Instant holdExpiresAt, Instant closedAt,
		Instant lastRemindedAt) {
}
