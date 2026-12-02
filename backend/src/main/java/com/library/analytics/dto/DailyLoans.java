package com.library.analytics.dto;

import java.time.LocalDate;

/** Loans issued and returned on one calendar day (library time zone). */
public record DailyLoans(LocalDate date, long borrowed, long returned) {
}
