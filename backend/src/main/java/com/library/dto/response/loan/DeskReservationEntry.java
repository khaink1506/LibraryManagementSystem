package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

import com.library.enums.ReservationStatus;

/**
 * One reservation in a book's group on the desk page.
 *
 * @param position 1 = next in line; only set while WAITING
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DeskReservationEntry {

	private Long id;
	private Long userId;
	private String memberName;
	private String memberEmail;
	private String memberAvatarUrl;
	private ReservationStatus status;
	private Integer position;
	private Instant queuedAt;
	private Instant readyAt;
	private Instant holdExpiresAt;
	private Instant closedAt;
	private Instant lastRemindedAt;
}
