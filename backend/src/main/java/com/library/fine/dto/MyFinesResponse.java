package com.library.fine.dto;

import java.util.List;

/**
 * @param unpaidTotalMinor what is still owed (partly paid fines count their remainder)
 * @param unpaidCount fines with something still owed
 * @param paidThisMonthMinor successful payments since the 1st of this month
 * @param blocked true when unpaid fines exceed the threshold: the reader cannot borrow or reserve
 */
public record MyFinesResponse(List<FineResponse> fines, List<EstimatedFine> estimated, long unpaidTotalMinor,
		int unpaidCount, long paidThisMonthMinor, long blockThresholdMinor, boolean blocked) {
}
