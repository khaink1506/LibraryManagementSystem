package com.library.service.user;

import com.library.dto.request.user.NotificationSettings;
import com.library.dto.request.user.ProfileRequest;
import com.library.dto.response.user.MeStats;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.user.UserResponse;
import com.library.enums.Role;
import org.springframework.data.domain.Pageable;

public interface UserService {

	UserResponse updateProfile(Long userId, ProfileRequest request);

	UserResponse updateNotifications(Long userId, NotificationSettings settings);

	UserResponse changeAvatar(Long userId, byte[] bytes);

	MeStats stats(Long userId);

	UserResponse getById(Long id);

	PageResponse<UserResponse> search(String q, Pageable pageable);

	UserResponse changeRole(Long userId, Role role, Long actingUserId);

}
