package com.library.user;

import java.io.IOException;

import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.user.dto.MeStats;
import com.library.user.dto.NotificationSettings;
import com.library.user.dto.ProfileRequest;
import com.library.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
	UserResponse me(@AuthenticationPrincipal Jwt jwt) {
		return userService.getById(userId(jwt));
	}

	@PutMapping
	UserResponse updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest request) {
		return userService.updateProfile(userId(jwt), request);
	}

	@PutMapping("/notifications")
	UserResponse updateNotifications(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody NotificationSettings settings) {
		return userService.updateNotifications(userId(jwt), settings);
	}

	// multipart field "file"; the size limit is spring.servlet.multipart.max-file-size
	@PostMapping(path = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	UserResponse changeAvatar(@AuthenticationPrincipal Jwt jwt, @RequestParam("file") MultipartFile file) {
		try {
			return userService.changeAvatar(userId(jwt), file.getBytes());
		}
		catch (IOException ex) {
			throw new BusinessException(ErrorCode.IMAGE_INVALID);
		}
	}

	@GetMapping("/stats")
	MeStats stats(@AuthenticationPrincipal Jwt jwt) {
		return userService.stats(userId(jwt));
	}

	private static Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}

}
