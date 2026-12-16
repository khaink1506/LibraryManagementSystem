package com.library.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Lending limits, the same for every reader. Also sent to the frontend so it can show them.
 *
 * @param maxActive books a reader may have out at once
 * @param periodDays length of a loan, and what each renewal adds to the due date
 * @param maxRenewals renewals allowed per loan
 */
@ConfigurationProperties("app.loans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoanProperties {

	private int maxActive;

	private int periodDays;

	private int maxRenewals;

}
