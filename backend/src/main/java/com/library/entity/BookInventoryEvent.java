package com.library.entity;

import java.time.Instant;

import com.library.enums.InventoryReason;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One change of a book's total copies; immutable. */
@Entity
@Table(name = "book_inventory_events")
public class BookInventoryEvent {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long bookId;

	@Column(updatable = false)
	private Long changedBy;

	@Column(nullable = false, updatable = false)
	private int fromTotal;

	@Column(nullable = false, updatable = false)
	private int toTotal;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private InventoryReason reason;

	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected BookInventoryEvent() {
		// required by JPA
	}

	public BookInventoryEvent(Long bookId, Long changedBy, int fromTotal, int toTotal, InventoryReason reason, Instant now) {
		this.bookId = bookId;
		this.changedBy = changedBy;
		this.fromTotal = fromTotal;
		this.toTotal = toTotal;
		this.reason = reason;
		this.createdAt = now;
	}

}
