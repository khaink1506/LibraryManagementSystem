package com.library.controller.loan;

import com.library.dto.request.loan.ReserveRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.loan.ReservationResponse;
import com.library.service.loan.ReservationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// the reader is always the token's subject: there is no userId parameter to tamper with
@RestController
@RequestMapping("/api/me/reservations")
public class MeReservationController {

	private final ReservationService reservationService;

	public MeReservationController(ReservationService reservationService) {
		this.reservationService = reservationService;
	}

	@GetMapping
	ApiResponse<PageResponse<ReservationResponse>> list(@AuthenticationPrincipal Long userId,
			@PageableDefault(sort = "queuedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(reservationService.myReservations(userId, pageable));
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<ReservationResponse> reserve(@AuthenticationPrincipal Long userId, @Valid @RequestBody ReserveRequest request) {
		return ApiResponse.ok(reservationService.reserve(userId, request.getBookId()));
	}

	@PostMapping("/{id}/cancel")
	ApiResponse<ReservationResponse> cancel(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
		return ApiResponse.ok(reservationService.cancel(userId, id));
	}

}
