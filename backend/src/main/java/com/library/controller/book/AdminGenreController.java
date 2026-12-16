package com.library.controller.book;

import java.util.List;

import com.library.dto.request.book.GenreRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.book.GenreResponse;
import com.library.dto.response.book.GenreTreeNode;
import com.library.service.book.GenreService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// ADMIN only: enforced by the /api/admin/** rule in SecurityConfig
@RestController
@RequestMapping("/api/admin/genres")
public class AdminGenreController {

	private final GenreService genreService;

	public AdminGenreController(GenreService genreService) {
		this.genreService = genreService;
	}

	// includes inactive genres, which the public /api/genres/tree hides
	@GetMapping("/tree")
	ApiResponse<List<GenreTreeNode>> tree() {
		return ApiResponse.success(genreService.tree(true));
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<GenreResponse> create(@Valid @RequestBody GenreRequest request) {
		return ApiResponse.success(genreService.create(request));
	}

	@PutMapping("/{id}")
	ApiResponse<GenreResponse> update(@PathVariable Long id, @Valid @RequestBody GenreRequest request) {
		return ApiResponse.success(genreService.update(id, request));
	}

	@DeleteMapping("/{id}")
	ApiResponse<Void> delete(@PathVariable Long id) {
		genreService.delete(id);
		return ApiResponse.success();
	}

}
