package com.library.loan.dto;

import java.util.List;

import com.library.fine.dto.MyFinesResponse;
import com.library.membership.dto.PlanResponse;
import com.library.reservation.dto.ReservationResponse;
import com.library.user.dto.UserResponse;

/**
 * Everything the librarian needs on one screen when a reader comes to the desk.
 *
 * @param fines what the reader owes and whether it blocks borrowing (the same view the reader gets on their fines page)
 */
public record MemberSummary(UserResponse user, PlanResponse plan, List<LoanResponse> activeLoans,
		List<ReservationResponse> openReservations, MyFinesResponse fines) {
}
