package com.library.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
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

	// display text of authorIds ("A, B"), read by search, lists and exports; written only from the author list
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
	private boolean active;

	// only BookRepository.incrementLoanCount writes it; read through sorting (sort=loanCount,desc)
	@Column(nullable = false, insertable = false, updatable = false)
	private int loanCount;

	// ids, not @ManyToMany Genre: consistent with Genre.parentId, and names are resolved in one query when needed
	@ElementCollection
	@CollectionTable(name = "book_genres", joinColumns = @JoinColumn(name = "book_id"))
	@Column(name = "genre_id")
	private Set<Long> genreIds = new HashSet<>();

	// same id-based link as genres, in the order the authors were entered
	@ElementCollection
	@CollectionTable(name = "book_authors", joinColumns = @JoinColumn(name = "book_id"))
	@OrderColumn(name = "sort_order")
	@Column(name = "author_id")
	private List<Long> authorIds = new ArrayList<>();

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

	/** @param authors in display order, without duplicates */
	public void updateDetails(String isbn, String title, List<Author> authors, String publisher, Integer publishedYear,
			String language, String description, String coverUrl, Set<Long> genreIds) {
		this.isbn = isbn;
		this.title = title;
		this.authorIds.clear();
		authors.forEach(a -> this.authorIds.add(a.getId()));
		this.author = String.join(", ", authors.stream().map(Author::getName).toList());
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

	/** Copies currently lent out: derived, never stored, so it cannot drift from the other counters. */
	public int getBorrowedCopies() {
		return totalCopies - availableCopies;
	}

	public boolean isActive() {
		return active;
	}

	public int getLoanCount() {
		return loanCount;
	}

	public Set<Long> getGenreIds() {
		return genreIds;
	}

	public List<Long> getAuthorIds() {
		return authorIds;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
