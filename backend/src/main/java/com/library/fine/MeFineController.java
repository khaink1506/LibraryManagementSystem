package com.library.fine;

import com.library.fine.dto.MyFinesResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	MyFinesResponse mine(@AuthenticationPrincipal Jwt jwt) {
		return fineService.myFines(Long.valueOf(jwt.getSubject()));
	}

}
