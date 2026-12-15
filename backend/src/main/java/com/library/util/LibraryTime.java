package com.library.util;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * One source of "now" for business rules. Instants are stored in UTC; calendar dates (due dates) are the library's
 * local dates, otherwise a book due on the 31st would count as overdue from 7:00 on the 31st in Vietnam.
 */
@Component
public class LibraryTime {

	private final ZoneId zone;

	public LibraryTime(@Value("${app.zone:Asia/Ho_Chi_Minh}") ZoneId zone) {
		this.zone = zone;
	}

	public ZoneId zone() {
		return zone;
	}

	// DATETIME(6) keeps microseconds and MySQL rounds extra digits; truncating keeps returned values equal to stored ones
	public Instant now() {
		return Instant.now().truncatedTo(ChronoUnit.MICROS);
	}

	public LocalDate today() {
		return LocalDate.now(zone);
	}

	/** Midnight at the start of this calendar day, library time. */
	public Instant startOf(LocalDate day) {
		return day.atStartOfDay(zone).toInstant();
	}

	/** Midnight of the 1st of the current month, library time. */
	public Instant startOfMonth() {
		return today().withDayOfMonth(1).atStartOfDay(zone).toInstant();
	}

	/** e.g. "+07:00", for grouping UTC timestamps by the library's calendar day in SQL (CONVERT_TZ). */
	public String utcOffset() {
		return zone.getRules().getOffset(Instant.now()).getId().replace("Z", "+00:00");
	}

}
