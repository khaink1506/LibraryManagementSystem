package com.library.dto.response.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * One row of the admin user list.
 *
 * @param enabled false = blocked
 * @param googleLinked the account is linked to a Google sign-in (googleSub set)
 * @param planName the plan that applies right now (an expired paid plan already counts as the default plan)
 * @param outstandingFinesMinor what the user still owes on unpaid fines
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserRow {

	private UserResponse user;
	private boolean enabled;
	private boolean googleLinked;
	private String planName;
	private boolean defaultPlan;
	private long activeLoans;
	private long outstandingFinesMinor;
}
