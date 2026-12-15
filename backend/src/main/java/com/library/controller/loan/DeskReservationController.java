package com.library.controller.loan;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.loan.DeskReservationGroup;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.loan.ReservationResponse;
import com.library.enums.DeskReservationFilter;
import com.library.enums.QueueDirection;
import com.library.service.loan.ReservationService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reservation queues at the desk (LIBRARIAN or ADMIN, SecurityConfig /api/desk/**). "Convert to loan" has no endpoint
 * here: POST /api/desk/loans already lends the copy held for that reader.
 */
@RestController
@RequestMapping("/api/desk/reservations")
public class DeskReservationController {

	private final ReservationService reservationService;

	public DeskReservationController(ReservationService reservationService) {
		this.reservationService = reservationService;
	}

	// pages are pages of books (sorted by title), each with its reservations; q matches the title or author
	@GetMapping
	ApiResponse<PageResponse<DeskReservationGroup>> list(@RequestParam(defaultValue = "OPEN") DeskReservationFilter status,
			@RequestParam(required = false) String q, @PageableDefault(size = 10) Pageable pageable) {
		return ApiResponse.ok(reservationService.deskQueues(status, q, pageable));
	}

	@PostMapping("/{id}/move")
	ApiResponse<Void> move(@PathVariable Long id, @RequestParam QueueDirection direction) {
		reservationService.move(id, direction == QueueDirection.UP);
		return ApiResponse.ok();
	}

	@PostMapping("/{id}/cancel")
	ApiResponse<ReservationResponse> cancel(@PathVariable Long id) {
		return ApiResponse.ok(reservationService.cancelAtDesk(id));
	}

	@PostMapping("/{id}/remind")
	ApiResponse<ReservationResponse> remind(@PathVariable Long id) {
		return ApiResponse.ok(reservationService.remind(id));
	}

}
