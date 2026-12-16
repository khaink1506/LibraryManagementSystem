package com.library.controller.book;

import java.util.List;

import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.book.GenreTreeNode;
import com.library.service.book.GenreService;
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
	ApiResponse<List<GenreTreeNode>> tree() {
		return ApiResponse.success(genreService.tree(false));
	}

}
