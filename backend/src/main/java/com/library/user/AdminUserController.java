package com.library.user;

import com.library.common.PageResponse;
import com.library.user.dto.AdminUserRow;
import com.library.user.dto.RoleChangeRequest;
import com.library.user.dto.UserResponse;
import com.library.user.dto.UserStatusRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only (SecurityConfig /api/admin/**)
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

	private final UserService userService;
	private final AdminUserService adminUserService;

	public AdminUserController(UserService userService, AdminUserService adminUserService) {
		this.userService = userService;
		this.adminUserService = adminUserService;
	}

	// q: name or email; role / status narrow the list (omit for all)
	@GetMapping
	PageResponse<AdminUserRow> search(@RequestParam(required = false) String q, @RequestParam(required = false) Role role,
			@RequestParam(required = false) AdminUserService.Status status, @PageableDefault(sort = "email") Pageable pageable) {
		return adminUserService.search(q, role, status, pageable);
	}

	// block (enabled=false) or unblock; the admin doing it comes from the token
	@PatchMapping("/{id}/status")
	AdminUserRow changeStatus(@PathVariable Long id, @Valid @RequestBody UserStatusRequest request, @AuthenticationPrincipal Jwt jwt) {
		return adminUserService.setEnabled(id, request.enabled(), Long.valueOf(jwt.getSubject()));
	}

	@PatchMapping("/{id}/role")
	UserResponse changeRole(@PathVariable Long id, @Valid @RequestBody RoleChangeRequest request, @AuthenticationPrincipal Jwt jwt) {
		return userService.changeRole(id, request.role(), Long.valueOf(jwt.getSubject()));
	}

}
