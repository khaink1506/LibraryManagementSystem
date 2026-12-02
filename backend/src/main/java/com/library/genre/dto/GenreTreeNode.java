package com.library.genre.dto;

import java.util.List;

// bookCount: distinct active books in this genre or any of its descendants (a book in two sub-genres counts once)
public record GenreTreeNode(Long id, String name, String description, String icon, String color, boolean active, int bookCount,
		List<GenreTreeNode> children) {
}
