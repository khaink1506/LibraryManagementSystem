package com.library.loan.dto;

/**
 * One row of the desk's loan list.
 *
 * @param fineMinor the fine charged on return, or for a loan still out and overdue what it would be if returned
 *     today; 0 when there is none
 * @param fineEstimated true when fineMinor is that estimate rather than a stored fine
 */
public record DeskLoanRow(LoanResponse loan, String memberName, String memberEmail, String memberAvatarUrl, long fineMinor,
		boolean fineEstimated) {
}
