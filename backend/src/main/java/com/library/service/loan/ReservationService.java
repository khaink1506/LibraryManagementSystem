package com.library.service.loan;

import java.util.List;
import java.util.Optional;

import com.library.dto.response.loan.DeskReservationGroup;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.loan.PickupResponse;
import com.library.dto.response.loan.ReservationResponse;
import com.library.enums.DeskReservationFilter;
import org.springframework.data.domain.Pageable;

public interface ReservationService {

	ReservationResponse reserve(Long userId, Long bookId);

	ReservationResponse cancel(Long userId, Long reservationId);

	ReservationResponse cancelAtDesk(Long reservationId);

	void move(Long reservationId, boolean up);

	ReservationResponse remind(Long reservationId);

	PageResponse<DeskReservationGroup> deskQueues(DeskReservationFilter filter, String q, Pageable pageable);

	void expireHold(Long reservationId);

	List<Long> expiredHoldIds();

	Optional<Long> claimReadyHold(Long userId, Long bookId);

	void passReturnedCopyOn(Long bookId);

	PageResponse<ReservationResponse> myReservations(Long userId, Pageable pageable);

	List<ReservationResponse> openReservations(Long userId);

	PageResponse<PickupResponse> readyHolds(Pageable pageable);

}
