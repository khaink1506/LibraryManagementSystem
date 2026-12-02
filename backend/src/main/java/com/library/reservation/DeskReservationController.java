package com.library.reservation;

import com.library.common.PageResponse;
import com.library.reservation.dto.DeskReservationGroup;
import com.library.reservation.dto.ReservationResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reservation queues at the desk (LIBRARIAN or ADMIN, SecurityConfig /api/desk/**). "Convert to loan" has no endpoint
 * here: POST /api/desk/loans already lends the copy held for that reader.
 */
@RestController
@RequestMapping("/api/desk/reservations")
public class DeskReservationController {

	public enum Direction {
		UP, DOWN
	}

	private final ReservationService reservationService;

	public DeskReservationController(ReservationService reservationService) {
		this.reservationService = reservationService;
	}

	// pages are pages of books (sorted by title), each with its reservations; q matches the title or author
	@GetMapping
	PageResponse<DeskReservationGroup> list(@RequestParam(defaultValue = "OPEN") DeskReservationFilter status,
			@RequestParam(required = false) String q, @PageableDefault(size = 10) Pageable pageable) {
		return reservationService.deskQueues(status, q, pageable);
	}

	@PostMapping("/{id}/move")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void move(@PathVariable Long id, @RequestParam Direction direction) {
		reservationService.move(id, direction == Direction.UP);
	}

	@PostMapping("/{id}/cancel")
	ReservationResponse cancel(@PathVariable Long id) {
		return reservationService.cancelAtDesk(id);
	}

	@PostMapping("/{id}/remind")
	ReservationResponse remind(@PathVariable Long id) {
		return reservationService.remind(id);
	}

}
