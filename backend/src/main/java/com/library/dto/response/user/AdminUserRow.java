package com.library.dto.response.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * One row of the admin user list.
 *
 * @param enabled false = blocked
 * @param outstandingFinesMinor what the user still owes on unpaid fines
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserRow {

	private UserResponse user;
	private boolean enabled;
	private long activeLoans;
	private long outstandingFinesMinor;
}
