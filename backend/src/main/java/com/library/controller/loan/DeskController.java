package com.library.controller.loan;

import java.time.LocalDate;

import com.library.dto.request.loan.CheckoutRequest;
import com.library.dto.request.loan.ReturnRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.loan.DeskLoanRow;
import com.library.dto.response.loan.LoanResponse;
import com.library.dto.response.user.MemberSummary;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.loan.PickupResponse;
import com.library.dto.response.user.UserResponse;
import com.library.enums.LoanTab;
import com.library.service.fine.FineService;
import com.library.service.loan.LoanService;
import com.library.service.membership.MembershipService;
import com.library.service.loan.ReservationService;
import com.library.service.user.UserService;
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
	ApiResponse<PageResponse<UserResponse>> searchMembers(@RequestParam(required = false) String q,
			@PageableDefault(sort = "fullName") Pageable pageable) {
		return ApiResponse.ok(userService.search(q, pageable));
	}

	@GetMapping("/members/{userId}")
	ApiResponse<MemberSummary> member(@PathVariable Long userId) {
		return ApiResponse.ok(new MemberSummary(userService.getById(userId), membershipService.currentPlan(userId),
				loanService.activeLoans(userId), reservationService.openReservations(userId), fineService.myFines(userId)));
	}

	// from/to: borrowed dates (library calendar days, both inclusive); userId: one reader (the admin user drawer);
	// the default sort shows the newest loans first
	@GetMapping("/loans")
	ApiResponse<PageResponse<DeskLoanRow>> loans(@RequestParam(defaultValue = "ALL") LoanTab tab, @RequestParam(required = false) Long userId,
			@RequestParam(required = false) String q, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to,
			@PageableDefault(sort = "borrowedAt", direction = Sort.Direction.DESC) Pageable pageable) {
		return ApiResponse.ok(loanService.deskLoans(tab, userId, q, from, to, pageable));
	}

	@GetMapping("/holds")
	ApiResponse<PageResponse<PickupResponse>> holdShelf(@PageableDefault(sort = "holdExpiresAt") Pageable pageable) {
		return ApiResponse.ok(reservationService.readyHolds(pageable));
	}

	@PostMapping("/loans")
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<LoanResponse> checkout(@Valid @RequestBody CheckoutRequest request, @AuthenticationPrincipal Long librarianId) {
		return ApiResponse.ok(loanService.checkout(request.getUserId(), request.getBookId(), librarianId));
	}

	// the body is optional: the desk's quick "Nhận trả" button sends none, which means GOOD
	@PostMapping("/loans/{id}/return")
	ApiResponse<LoanResponse> returnLoan(@PathVariable Long id, @RequestBody(required = false) ReturnRequest request,
			@AuthenticationPrincipal Long librarianId) {
		return ApiResponse.ok(loanService.returnLoan(id, librarianId, request == null ? null : request.getCondition()));
	}

	@PostMapping("/loans/{id}/renew")
	ApiResponse<LoanResponse> renew(@PathVariable Long id) {
		return ApiResponse.ok(loanService.renew(id, null));
	}

}
