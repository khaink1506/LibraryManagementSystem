package com.library.dto.response.user;

import com.library.dto.response.fine.MyFinesResponse;
import com.library.dto.response.loan.LoanResponse;
import com.library.dto.response.loan.ReservationResponse;
import com.library.dto.response.membership.PlanResponse;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Everything the librarian needs on one screen when a reader comes to the desk.
 *
 * @param fines what the reader owes and whether it blocks borrowing (the same view the reader gets on their fines page)
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MemberSummary {

	private UserResponse user;
	private PlanResponse plan;
	private List<LoanResponse> activeLoans;
	private List<ReservationResponse> openReservations;
	private MyFinesResponse fines;
}
