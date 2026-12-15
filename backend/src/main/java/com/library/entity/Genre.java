package com.library.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "genres")
public class Genre {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String name;

	// a plain id instead of @ManyToOne: the tree is always built from one flat query, never by walking proxies
	private Long parentId;

	private String description;

	private String icon;

	private String color;

	@Column(nullable = false)
	private boolean active = true;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected Genre() {
		// required by JPA
	}

	public Genre(String name, Long parentId) {
		this.name = name;
		this.parentId = parentId;
	}

	/** Callers must check {@link GenreService#wouldCreateCycle} first. */
	public void update(String name, Long parentId) {
		this.name = name;
		this.parentId = parentId;
	}

	public void updateDetails(String description, String icon, String color, boolean active) {
		this.description = description;
		this.icon = icon;
		this.color = color;
		this.active = active;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public Long getParentId() {
		return parentId;
	}

	public String getDescription() {
		return description;
	}

	public String getIcon() {
		return icon;
	}

	public String getColor() {
		return color;
	}

	public boolean isActive() {
		return active;
	}

}
