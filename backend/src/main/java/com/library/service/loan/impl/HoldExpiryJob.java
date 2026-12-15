package com.library.service.loan.impl;

import com.library.service.loan.ReservationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Releases holds nobody picked up in time. Each hold expires in its own transaction (through the service proxy),
 * so one failure does not undo the others.
 */
@Component
public class HoldExpiryJob {

	private static final Logger log = LoggerFactory.getLogger(HoldExpiryJob.class);

	private final ReservationService reservationService;

	public HoldExpiryJob(ReservationService reservationService) {
		this.reservationService = reservationService;
	}

	@Scheduled(fixedDelayString = "${app.reservations.expiry-check-interval:PT1M}")
	public void expireHolds() {
		for (Long id : reservationService.expiredHoldIds()) {
			try {
				reservationService.expireHold(id);
			}
			catch (RuntimeException ex) {
				// retried on the next run; the hold stays READY until then
				log.warn("Could not expire hold {}", id, ex);
			}
		}
	}

}
