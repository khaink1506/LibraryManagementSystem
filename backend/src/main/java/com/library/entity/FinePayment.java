package com.library.entity;

import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.library.enums.PaymentMethod;
import com.library.enums.PaymentStatus;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

/** One checkout attempt through the simulated gateway, or a payment an admin recorded at the desk; immutable once saved. */
@Entity
@Table(name = "fine_payments")
public class FinePayment {

	/** The part of a payment that went to one fine. */
	@Embeddable
	@Getter
	@EqualsAndHashCode
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Item {

		@Column(name = "fine_id")
		private Long fineId;

		@Column(name = "amount_minor")
		private long amountMinor;
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false, length = 32)
	private String code;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private PaymentMethod method;

	@Column(nullable = false, updatable = false)
	private long amountMinor;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private PaymentStatus status;

	@Column(updatable = false, columnDefinition = "char(4)")
	private String cardLast4;

	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	// the admin who recorded a desk payment (CASH/TRANSFER); null when the reader paid online
	@Column(updatable = false)
	private Long recordedBy;

	@Column(updatable = false, length = 500)
	private String note;

	@ElementCollection
	@CollectionTable(name = "fine_payment_items", joinColumns = @JoinColumn(name = "payment_id"))
	private List<Item> items = new ArrayList<>();

	protected FinePayment() {
		// required by JPA
	}

	public FinePayment(Long userId, String code, PaymentMethod method, long amountMinor, PaymentStatus status, String cardLast4, Instant now) {
		this.userId = userId;
		this.code = code;
		this.method = method;
		this.amountMinor = amountMinor;
		this.status = status;
		this.cardLast4 = cardLast4;
		this.createdAt = now;
	}

	/** Money an admin received at the desk: never declined, so always SUCCEEDED. */
	public static FinePayment atDesk(Long userId, String code, PaymentMethod method, long amountMinor, Long recordedBy, String note,
			Instant now) {
		FinePayment payment = new FinePayment(userId, code, method, amountMinor, PaymentStatus.SUCCEEDED, null, now);
		payment.recordedBy = recordedBy;
		payment.note = note;
		return payment;
	}

	public Long getRecordedBy() {
		return recordedBy;
	}

	public String getNote() {
		return note;
	}

	public void addItem(Long fineId, long amountMinor) {
		items.add(new Item(fineId, amountMinor));
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public String getCode() {
		return code;
	}

	public PaymentMethod getMethod() {
		return method;
	}

	public long getAmountMinor() {
		return amountMinor;
	}

	public PaymentStatus getStatus() {
		return status;
	}

	public String getCardLast4() {
		return cardLast4;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public List<Item> getItems() {
		return items;
	}

}
