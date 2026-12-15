package com.library.dto.response.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GenreResponse {

	private Long id;
	private String name;
	private Long parentId;
	private String description;
	private String icon;
	private String color;
	private boolean active;

}
