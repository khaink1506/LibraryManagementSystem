package com.library.dto.response.policy;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/** How long a READY copy waits at the desk. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HoldPeriod {

	private int holdPeriodDays;
}
