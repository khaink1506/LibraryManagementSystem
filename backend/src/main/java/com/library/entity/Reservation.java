package com.library.entity;

import java.time.Duration;
import java.time.Instant;

import com.library.enums.ReservationStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * WAITING -> READY -> FULFILLED, and WAITING/READY -> CANCELLED, READY -> EXPIRED. Closed states are final.
 */
@Entity
@Table(name = "reservations")
public class Reservation {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long bookId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private ReservationStatus status;

	@Column(nullable = false, updatable = false)
	private Instant queuedAt;

	private Instant readyAt;

	private Instant holdExpiresAt;

	private Instant closedAt;

	// position in the book's queue, lower = nearer the head; staff can swap it with a neighbour (queuedAt never changes)
	@Column(nullable = false)
	private long queueRank;

	// last "Nhắc nhận sách" from the desk
	private Instant lastRemindedAt;

	// extra safety net; the per-book row lock already serializes writers
	@Version
	private long version;

	protected Reservation() {
		// required by JPA
	}

	/** @param queueRank behind everyone already queued for this book (caller holds the book row lock) */
	public static Reservation waiting(Long userId, Long bookId, Instant now, long queueRank) {
		Reservation reservation = new Reservation();
		reservation.userId = userId;
		reservation.bookId = bookId;
		reservation.status = ReservationStatus.WAITING;
		reservation.queuedAt = now;
		reservation.queueRank = queueRank;
		return reservation;
	}

	/** Trades places in the queue with a neighbour; both must be WAITING for the same book. */
	public void swapRankWith(Reservation other) {
		requireStatus(ReservationStatus.WAITING);
		other.requireStatus(ReservationStatus.WAITING);
		long mine = queueRank;
		this.queueRank = other.queueRank;
		other.queueRank = mine;
	}

	public void markReminded(Instant now) {
		this.lastRemindedAt = now;
	}

	/** A copy is set aside for this reader until {@code holdExpiresAt}. */
	public void markReady(Instant now, int holdDays) {
		requireStatus(ReservationStatus.WAITING);
		this.status = ReservationStatus.READY;
		this.readyAt = now;
		this.holdExpiresAt = now.plus(Duration.ofDays(holdDays));
	}

	/** The reader collected the held copy at the desk. */
	public void fulfil(Instant now) {
		requireStatus(ReservationStatus.READY);
		close(ReservationStatus.FULFILLED, now);
	}

	public void cancel(Instant now) {
		if (!isOpen()) {
			throw new IllegalStateException("Reservation " + id + " is already " + status);
		}
		close(ReservationStatus.CANCELLED, now);
	}

	public void expire(Instant now) {
		requireStatus(ReservationStatus.READY);
		close(ReservationStatus.EXPIRED, now);
	}

	public boolean isOpen() {
		return ReservationStatus.OPEN.contains(status);
	}

	public boolean isHoldExpiredAt(Instant now) {
		return status == ReservationStatus.READY && !holdExpiresAt.isAfter(now);
	}

	private void close(ReservationStatus finalStatus, Instant now) {
		this.status = finalStatus;
		this.closedAt = now;
	}

	private void requireStatus(ReservationStatus expected) {
		if (status != expected) {
			throw new IllegalStateException("Reservation " + id + " is " + status + ", expected " + expected);
		}
	}

	public Long getId() {
		return id;
	}

	public Long getUserId() {
		return userId;
	}

	public Long getBookId() {
		return bookId;
	}

	public ReservationStatus getStatus() {
		return status;
	}

	public Instant getQueuedAt() {
		return queuedAt;
	}

	public Instant getReadyAt() {
		return readyAt;
	}

	public Instant getHoldExpiresAt() {
		return holdExpiresAt;
	}

	public Instant getClosedAt() {
		return closedAt;
	}

	public long getQueueRank() {
		return queueRank;
	}

	public Instant getLastRemindedAt() {
		return lastRemindedAt;
	}

}
