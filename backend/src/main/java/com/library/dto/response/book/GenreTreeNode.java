package com.library.dto.response.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

// bookCount: distinct active books in this genre or any of its descendants (a book in two sub-genres counts once)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GenreTreeNode {

	private Long id;
	private String name;
	private String description;
	private String icon;
	private String color;
	private boolean active;
	private int bookCount;
	private List<GenreTreeNode> children;
}
