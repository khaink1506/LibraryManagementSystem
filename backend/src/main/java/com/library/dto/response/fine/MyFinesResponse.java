package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * @param unpaidTotalMinor what is still owed (partly paid fines count their remainder)
 * @param unpaidCount fines with something still owed
 * @param paidThisMonthMinor successful payments since the 1st of this month
 * @param blocked true when unpaid fines exceed the threshold: the reader cannot borrow or reserve
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MyFinesResponse {

	private List<FineResponse> fines;
	private List<EstimatedFine> estimated;
	private long unpaidTotalMinor;
	private int unpaidCount;
	private long paidThisMonthMinor;
	private long blockThresholdMinor;
	private boolean blocked;
}
