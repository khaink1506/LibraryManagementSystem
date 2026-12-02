package com.library.user.dto;

/**
 * One row of the admin user list.
 *
 * @param enabled false = blocked
 * @param googleLinked the account is linked to a Google sign-in (googleSub set)
 * @param planName the plan that applies right now (an expired paid plan already counts as the default plan)
 * @param outstandingFinesMinor what the user still owes on unpaid fines
 */
public record AdminUserRow(UserResponse user, boolean enabled, boolean googleLinked, String planName, boolean defaultPlan,
		long activeLoans, long outstandingFinesMinor) {
}
