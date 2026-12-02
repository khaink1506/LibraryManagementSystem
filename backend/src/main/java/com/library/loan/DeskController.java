package com.library.loan;

import java.time.LocalDate;

import com.library.common.PageResponse;
import com.library.fine.FineService;
import com.library.loan.dto.CheckoutRequest;
import com.library.loan.dto.DeskLoanRow;
import com.library.loan.dto.LoanResponse;
import com.library.loan.dto.MemberSummary;
import com.library.loan.dto.ReturnRequest;
import com.library.membership.MembershipService;
import com.library.reservation.ReservationService;
import com.library.reservation.dto.PickupResponse;
import com.library.user.UserService;
import com.library.user.dto.UserResponse;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The librarian's desk (LIBRARIAN or ADMIN, SecurityConfig /api/desk/**). Here a userId in the request is the reader
 * being served; the librarian doing the work is always taken from the token and stored as issued_by / returned_to.
 */
@RestController
@RequestMapping("/api/desk")
public class DeskController {

	private final LoanService loanService;
	private final ReservationService reservationService;
	private final MembershipService membershipService;
	private final UserService userService;
	private final FineService fineService;

	public DeskController(LoanService loanService, ReservationService reservationService,
			MembershipService membershipService, UserService userService, FineService fineService) {
		this.fineService = fineService;
		this.loanService = loanService;
		this.reservationService = reservationService;
		this.membershipService = membershipService;
		this.userService = userService;
	}

	@GetMapping("/members")
	PageResponse<UserResponse> searchMembers(@RequestParam(required = false) String q,
			@PageableDefault(sort = "fullName") Pageable pageable) {
		return userService.search(q, pageable);
	}

	@GetMapping("/members/{userId}")
	MemberSummary member(@PathVariable Long userId) {
		return new MemberSummary(userService.getById(userId), membershipService.currentPlan(userId),
				loanService.activeLoans(userId), reservationService.openReservations(userId), fineService.myFines(userId));
	}

	// from/to: borrowed dates (library calendar days, both inclusive); userId: one reader (the admin user drawer);
	// the default sort shows the newest loans first
	@GetMapping("/loans")
	PageResponse<DeskLoanRow> loans(@RequestParam(defaultValue = "ALL") LoanTab tab, @RequestParam(required = false) Long userId,
			@RequestParam(required = false) String q, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to,
			@PageableDefault(sort = "borrowedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return loanService.deskLoans(tab, userId, q, from, to, pageable);
	}

	@GetMapping("/holds")
	PageResponse<PickupResponse> holdShelf(@PageableDefault(sort = "holdExpiresAt") Pageable pageable) {
		return reservationService.readyHolds(pageable);
	}

	@PostMapping("/loans")
	@ResponseStatus(HttpStatus.CREATED)
	LoanResponse checkout(@Valid @RequestBody CheckoutRequest request, @AuthenticationPrincipal Jwt jwt) {
		return loanService.checkout(request.userId(), request.bookId(), librarian(jwt));
	}

	// the body is optional: the desk's quick "Nhận trả" button sends none, which means GOOD
	@PostMapping("/loans/{id}/return")
	LoanResponse returnLoan(@PathVariable Long id, @RequestBody(required = false) ReturnRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		return loanService.returnLoan(id, librarian(jwt), request == null ? null : request.condition());
	}

	@PostMapping("/loans/{id}/renew")
	LoanResponse renew(@PathVariable Long id) {
		return loanService.renew(id, null);
	}

	private static Long librarian(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}

}
