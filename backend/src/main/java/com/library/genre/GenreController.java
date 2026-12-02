package com.library.genre;

import java.util.List;

import com.library.genre.dto.GenreTreeNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/genres")
public class GenreController {

	private final GenreService genreService;

	public GenreController(GenreService genreService) {
		this.genreService = genreService;
	}

	@GetMapping("/tree")
	List<GenreTreeNode> tree() {
		return genreService.tree(false);
	}

}
