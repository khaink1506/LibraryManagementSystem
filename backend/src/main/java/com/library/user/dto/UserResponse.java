package com.library.user.dto;

import java.time.Instant;

import com.library.user.Role;

/**
 * @param avatarUrl null = no picture (the UI shows initials)
 * @param hasPassword false for accounts that only sign in with Google: they cannot change a password
 */
public record UserResponse(Long id, String email, String fullName, Role role, Instant createdAt, String phone, String address,
		String avatarUrl, boolean hasPassword, boolean notifyDueReminders, boolean notifyReservationReady) {
}
