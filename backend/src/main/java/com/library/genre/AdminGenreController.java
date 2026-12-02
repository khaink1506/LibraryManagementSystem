package com.library.genre;

import java.util.List;

import com.library.genre.dto.GenreRequest;
import com.library.genre.dto.GenreResponse;
import com.library.genre.dto.GenreTreeNode;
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
	List<GenreTreeNode> tree() {
		return genreService.tree(true);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	GenreResponse create(@Valid @RequestBody GenreRequest request) {
		return genreService.create(request);
	}

	@PutMapping("/{id}")
	GenreResponse update(@PathVariable Long id, @Valid @RequestBody GenreRequest request) {
		return genreService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void delete(@PathVariable Long id) {
		genreService.delete(id);
	}

}
