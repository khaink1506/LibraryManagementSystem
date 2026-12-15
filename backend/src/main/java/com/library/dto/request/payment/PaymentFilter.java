package com.library.dto.request.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

import com.library.enums.PaymentKind;
import com.library.enums.PaymentSource;
import com.library.enums.PaymentStatus;

/** Admin payment list filters. from = first day, to = last day (library calendar days, both inclusive); any field may be null. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentFilter {

	private PaymentKind kind;
	private PaymentStatus status;
	private PaymentSource source;
	private LocalDate from;
	private LocalDate to;
	private String q;
}
