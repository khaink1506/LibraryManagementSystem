package com.library.loan.dto;

import com.library.loan.ReturnCondition;

/** @param condition null means GOOD */
public record ReturnRequest(ReturnCondition condition) {
}
