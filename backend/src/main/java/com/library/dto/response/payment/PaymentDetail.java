package com.library.dto.response.payment;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/**
 * A payment with what it paid for and its timeline. Every step happens at the same instant: the simulated gateway
 * answers immediately, so there is no authorize/capture delay or webhook to wait for.
 *
 * @param recordedBy the admin who recorded a desk payment, else null
 * @param note the admin's note on a desk payment, else null
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentDetail {

	private PaymentRow payment;
	private String recordedBy;
	private String note;
	private List<Item> items;
	private List<Event> timeline;

	/**
	 * @param title the book of a fine, or the plan name
	 * @param detail e.g. "Trễ 5 ngày" or "1 năm (12 kỳ)"
	 */
	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Item {

		private String title;
		private String detail;
		private long amountMinor;
	}

	/**
	 * @param type CREATED, APPROVED (gateway accepted), DECLINED (gateway refused), RECORDED (desk payment) or APPLIED
	 *     (the money went to the fines / plan)
	 * @param detail the admin's name for RECORDED, otherwise null
	 */
	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Event {

		private String type;
		private Instant at;
		private String detail;
	}

}
