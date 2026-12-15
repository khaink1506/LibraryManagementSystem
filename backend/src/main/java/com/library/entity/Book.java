package com.library.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "books")
public class Book {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(length = 13, columnDefinition = "char(13)")
	private String isbn;

	@Column(nullable = false)
	private String title;

	@Column(nullable = false)
	private String author;

	private String publisher;

	private Integer publishedYear;

	private String language;

	@Column(length = 4000)
	private String description;

	@Column(length = 500)
	private String coverUrl;

	// stock columns are written on INSERT only; afterwards they change exclusively through the conditional
	// UPDATEs in BookRepository, so saving edited book details can never overwrite a concurrent stock change
	@Column(nullable = false, updatable = false)
	private int totalCopies;

	@Column(nullable = false, updatable = false)
	private int availableCopies;

	@Column(nullable = false, updatable = false)
	private int onHoldCopies;

	@Column(nullable = false, updatable = false)
	private boolean active;

	// DB defaults on INSERT, then only BookRepository.refreshRating writes them
	@Column(nullable = false, insertable = false, updatable = false, precision = 3, scale = 2)
	private BigDecimal avgRating;

	@Column(nullable = false, insertable = false, updatable = false)
	private int reviewCount;

	// only BookRepository.incrementLoanCount writes it; read through sorting (sort=loanCount,desc)
	@Column(nullable = false, insertable = false, updatable = false)
	private int loanCount;

	// ids, not @ManyToMany Genre: consistent with Genre.parentId, and names are resolved in one query when needed
	@ElementCollection
	@CollectionTable(name = "book_genres", joinColumns = @JoinColumn(name = "book_id"))
	@Column(name = "genre_id")
	private Set<Long> genreIds = new HashSet<>();

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected Book() {
		// required by JPA
	}

	public Book(int totalCopies) {
		this.totalCopies = totalCopies;
		this.availableCopies = totalCopies;
		this.active = true;
	}

	public void updateDetails(String isbn, String title, String author, String publisher, Integer publishedYear,
			String language, String description, String coverUrl, Set<Long> genreIds) {
		this.isbn = isbn;
		this.title = title;
		this.author = author;
		this.publisher = publisher;
		this.publishedYear = publishedYear;
		this.language = language;
		this.description = description;
		this.coverUrl = coverUrl;
		this.genreIds.clear();
		this.genreIds.addAll(genreIds);
	}

	public Long getId() {
		return id;
	}

	public String getIsbn() {
		return isbn;
	}

	public String getTitle() {
		return title;
	}

	public String getAuthor() {
		return author;
	}

	public String getPublisher() {
		return publisher;
	}

	public Integer getPublishedYear() {
		return publishedYear;
	}

	public String getLanguage() {
		return language;
	}

	public String getDescription() {
		return description;
	}

	public String getCoverUrl() {
		return coverUrl;
	}

	public int getTotalCopies() {
		return totalCopies;
	}

	public int getAvailableCopies() {
		return availableCopies;
	}

	public int getOnHoldCopies() {
		return onHoldCopies;
	}

	/** Copies currently lent out: derived, never stored, so it cannot drift from the other counters. */
	public int getBorrowedCopies() {
		return totalCopies - availableCopies - onHoldCopies;
	}

	public boolean isActive() {
		return active;
	}

	public BigDecimal getAvgRating() {
		return avgRating;
	}

	public int getLoanCount() {
		return loanCount;
	}

	public int getReviewCount() {
		return reviewCount;
	}

	public Set<Long> getGenreIds() {
		return genreIds;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
