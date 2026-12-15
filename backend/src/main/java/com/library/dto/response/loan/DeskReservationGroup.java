package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * A book and its reservations matching the desk filter: READY holds first, then the WAITING queue in order, then
 * closed ones newest first.
 *
 * @param waitingCount readers in the queue, whatever the filter
 * @param readyCount copies held for a reader, whatever the filter
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DeskReservationGroup {

	private Long bookId;
	private String title;
	private String author;
	private String coverUrl;
	private int totalCopies;
	private int availableCopies;
	private int onHoldCopies;
	private int waitingCount;
	private int readyCount;
	private List<DeskReservationEntry> entries;
}
