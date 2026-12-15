package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.ReservationStatus;

/**
 * @param queuePosition 1 = next in line; only set while WAITING
 * @param queueLength readers waiting for this book in total (this one included); only set while WAITING
 * @param lastRemindedAt last "Nhắc nhận sách" from the desk, null if never
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReservationResponse {

	private Long id;
	private Long bookId;
	private String bookTitle;
	private String bookAuthor;
	private String bookCoverUrl;
	private ReservationStatus status;
	private Integer queuePosition;
	private Integer queueLength;
	private Instant queuedAt;
	private Instant readyAt;
	private Instant holdExpiresAt;
	private Instant closedAt;
	private Instant lastRemindedAt;
}
