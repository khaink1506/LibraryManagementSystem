package com.library.dto.response.user;

import java.time.Instant;

import com.library.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * @param avatarUrl null = no picture (the UI shows initials)
 * @param hasPassword false for accounts that only sign in with Google: they cannot change a password
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

	private Long id;
	private String email;
	private String fullName;
	private Role role;
	private Instant createdAt;
	private String phone;
	private String address;
	private String avatarUrl;
	private boolean hasPassword;
	private boolean notifyDueReminders;
	private boolean notifyReservationReady;

}
