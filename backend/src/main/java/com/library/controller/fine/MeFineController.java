package com.library.controller.fine;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.fine.MyFinesResponse;
import com.library.service.fine.FineService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/fines")
public class MeFineController {

	private final FineService fineService;

	public MeFineController(FineService fineService) {
		this.fineService = fineService;
	}

	@GetMapping
	ApiResponse<MyFinesResponse> mine(@AuthenticationPrincipal Long userId) {
		return ApiResponse.success(fineService.myFines(userId));
	}

}
