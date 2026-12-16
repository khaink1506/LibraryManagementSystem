package com.library.controller.user;

import com.library.dto.request.user.RoleChangeRequest;
import com.library.dto.request.user.UserStatusRequest;
import com.library.dto.response.user.AdminUserRow;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.user.UserResponse;
import com.library.enums.Role;
import com.library.enums.UserStatus;
import com.library.service.user.AdminUserService;
import com.library.service.user.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
	ApiResponse<PageResponse<AdminUserRow>> search(@RequestParam(required = false) String q, @RequestParam(required = false) Role role,
			@RequestParam(required = false) UserStatus status, @PageableDefault(sort = "email") Pageable pageable) {
		return ApiResponse.success(adminUserService.search(q, role, status, pageable));
	}

	// block (enabled=false) or unblock; the admin doing it comes from the token
	@PatchMapping("/{id}/status")
	ApiResponse<AdminUserRow> changeStatus(@PathVariable Long id, @Valid @RequestBody UserStatusRequest request, @AuthenticationPrincipal Long adminId) {
		return ApiResponse.success(adminUserService.setEnabled(id, request.getEnabled(), adminId));
	}

	@PatchMapping("/{id}/role")
	ApiResponse<UserResponse> changeRole(@PathVariable Long id, @Valid @RequestBody RoleChangeRequest request, @AuthenticationPrincipal Long adminId) {
		return ApiResponse.success(userService.changeRole(id, request.getRole(), adminId));
	}

}
