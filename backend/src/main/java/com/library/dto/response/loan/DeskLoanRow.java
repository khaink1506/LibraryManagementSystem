package com.library.dto.response.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * One row of the desk's loan list.
 *
 * @param fineMinor the fine charged on return, or for a loan still out and overdue what it would be if returned
 *     today; 0 when there is none
 * @param fineEstimated true when fineMinor is that estimate rather than a stored fine
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DeskLoanRow {

	private LoanResponse loan;
	private String memberName;
	private String memberEmail;
	private String memberAvatarUrl;
	private long fineMinor;
	private boolean fineEstimated;
}
