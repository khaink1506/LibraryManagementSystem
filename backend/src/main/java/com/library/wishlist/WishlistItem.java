package com.library.wishlist;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "wishlist_items")
public class WishlistItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, updatable = false)
	private Long userId;

	@Column(nullable = false, updatable = false)
	private Long bookId;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected WishlistItem() {
		// required by JPA
	}

	// only WishlistRepository.setNotify writes it
	@Column(nullable = false, insertable = false, updatable = false)
	private boolean notifyWhenAvailable;

	public Long getBookId() {
		return bookId;
	}

	public boolean isNotifyWhenAvailable() {
		return notifyWhenAvailable;
	}

}
