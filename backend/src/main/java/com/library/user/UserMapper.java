package com.library.user;

import com.library.user.dto.UserResponse;

public final class UserMapper {

	private UserMapper() {
	}

	/** Public URL of a stored avatar file (users.avatar_file), null when the user has none. */
	public static String avatarUrl(String avatarFile) {
		return avatarFile == null ? null : "/api/avatars/" + avatarFile;
	}

	// passwordHash and googleSub are deliberately never mapped (only whether a password exists)
	public static UserResponse toResponse(User user) {
		return new UserResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole(), user.getCreatedAt(),
				user.getPhone(), user.getAddress(), avatarUrl(user.getAvatarFile()),
				user.getPasswordHash() != null, user.isNotifyDueReminders(), user.isNotifyReservationReady());
	}

}
