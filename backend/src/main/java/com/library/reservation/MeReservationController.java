package com.library.reservation;

import com.library.common.PageResponse;
import com.library.reservation.dto.ReservationResponse;
import com.library.reservation.dto.ReserveRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	PageResponse<ReservationResponse> list(@AuthenticationPrincipal Jwt jwt,
			@PageableDefault(sort = "queuedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return reservationService.myReservations(userId(jwt), pageable);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ReservationResponse reserve(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReserveRequest request) {
		return reservationService.reserve(userId(jwt), request.bookId());
	}

	@PostMapping("/{id}/cancel")
	ReservationResponse cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		return reservationService.cancel(userId(jwt), id);
	}

	private static Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}

}
