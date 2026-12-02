package com.library.genre;

import com.library.genre.dto.GenreResponse;

public final class GenreMapper {

	private GenreMapper() {
	}

	public static GenreResponse toResponse(Genre genre) {
		return new GenreResponse(genre.getId(), genre.getName(), genre.getParentId(), genre.getDescription(), genre.getIcon(),
				genre.getColor(), genre.isActive());
	}

}
