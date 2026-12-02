package com.library.reservation.dto;

import java.util.List;

/**
 * A book and its reservations matching the desk filter: READY holds first, then the WAITING queue in order, then
 * closed ones newest first.
 *
 * @param waitingCount readers in the queue, whatever the filter
 * @param readyCount copies held for a reader, whatever the filter
 */
public record DeskReservationGroup(Long bookId, String title, String author, String coverUrl, int totalCopies,
		int availableCopies, int onHoldCopies, int waitingCount, int readyCount, List<DeskReservationEntry> entries) {
}
