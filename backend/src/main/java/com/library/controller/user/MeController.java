package com.library.controller.user;

import java.io.IOException;

import com.library.dto.request.user.NotificationSettings;
import com.library.dto.request.user.ProfileRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.user.MeStats;
import com.library.dto.response.user.UserResponse;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.service.user.UserService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/me")
public class MeController {

	private final UserService userService;

	public MeController(UserService userService) {
		this.userService = userService;
	}

	// identity comes from the verified token's "sub", never from a request parameter
	@GetMapping
	ApiResponse<UserResponse> me(@AuthenticationPrincipal Long userId) {
		return ApiResponse.success(userService.getById(userId));
	}

	@PutMapping
	ApiResponse<UserResponse> updateProfile(@AuthenticationPrincipal Long userId, @Valid @RequestBody ProfileRequest request) {
		return ApiResponse.success(userService.updateProfile(userId, request));
	}

	@PutMapping("/notifications")
	ApiResponse<UserResponse> updateNotifications(@AuthenticationPrincipal Long userId, @Valid @RequestBody NotificationSettings settings) {
		return ApiResponse.success(userService.updateNotifications(userId, settings));
	}

	// multipart field "file"; the size limit is spring.servlet.multipart.max-file-size
	@PostMapping(path = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	ApiResponse<UserResponse> changeAvatar(@AuthenticationPrincipal Long userId, @RequestParam("file") MultipartFile file) {
		try {
			return ApiResponse.success(userService.changeAvatar(userId, file.getBytes()));
		}
		catch (IOException ex) {
			throw new BusinessException(ErrorCode.IMAGE_INVALID);
		}
	}

	@GetMapping("/stats")
	ApiResponse<MeStats> stats(@AuthenticationPrincipal Long userId) {
		return ApiResponse.success(userService.stats(userId));
	}

}
