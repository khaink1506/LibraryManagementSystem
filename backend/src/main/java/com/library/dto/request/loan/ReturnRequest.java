package com.library.dto.request.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import com.library.enums.ReturnCondition;

/** @param condition null means GOOD */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReturnRequest {

	private ReturnCondition condition;
}
