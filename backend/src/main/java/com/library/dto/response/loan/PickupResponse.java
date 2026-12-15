package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * A copy waiting on the hold shelf for a reader to collect it at the desk.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PickupResponse {

	private Long reservationId;
	private Long userId;
	private String userFullName;
	private String userEmail;
	private Long bookId;
	private String bookTitle;
	private Instant holdExpiresAt;
}
