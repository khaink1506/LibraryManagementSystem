package com.library.service.fine.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.Instant;
import java.time.LocalDate;

import com.library.entity.Fine;
import com.library.entity.LibraryPolicy;
import com.library.entity.Loan;
import org.junit.jupiter.api.Test;

class FineServiceImplEstimateTest {

	private static final LocalDate TODAY = LocalDate.of(2026, 1, 10);

	// 3 days late
	private final Loan loan = Loan.issue(1L, 1L, 1L, Instant.EPOCH, TODAY.minusDays(3));

	@Test
	void noFineYetUsesFormula() {
		assertEquals(15_000L, owed(null, policy(5_000, 0, 100_000)));
		assertEquals(0L, owed(null, policy(5_000, 5, 100_000)));
		assertEquals(12_000L, owed(null, policy(5_000, 0, 12_000)));
	}

	@Test
	void waivedFineHasNoEstimate() {
		Fine fine = fine(30_000);
		fine.waive(1L, "test", Instant.EPOCH);
		assertNull(owed(fine, policy(5_000, 0, 100_000)));
	}

	@Test
	void recordedAmountIsNeverLowered() {
		assertEquals(30_000L, owed(fine(30_000), policy(5_000, 0, 10_000)));
		assertEquals(15_000L, owed(fine(15_000), policy(5_000, 5, 100_000)));
		assertEquals(20_000L, owed(fine(10_000), policy(10_000, 1, 100_000)));
	}

	@Test
	void paidFineFollowsTheSameRule() {
		Fine fine = fine(10_000);
		fine.pay(10_000);
		assertEquals(15_000L, owed(fine, policy(5_000, 0, 100_000)));
	}

	private Long owed(Fine fine, LibraryPolicy policy) {
		return FineServiceImpl.owedIfReturnedToday(loan, fine, policy, TODAY);
	}

	private static Fine fine(long amount) {
		return Fine.create(1L, 1L, 1, 5_000, amount, Instant.EPOCH);
	}

	private static LibraryPolicy policy(long perDay, int graceDays, long cap) {
		// the constructor is protected (JPA only)
		LibraryPolicy policy = new LibraryPolicy() {
		};
		policy.update(perDay, graceDays, cap, 0, 1L);
		return policy;
	}

}
