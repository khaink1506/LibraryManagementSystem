package com.library.controller.book;

import com.library.dto.request.book.AuthorRequest;
import com.library.dto.response.book.AuthorResponse;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.service.book.AuthorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN and LIBRARIAN (see SecurityConfig, which lets librarians into this one /api/admin path). */
@RestController
@RequestMapping("/api/admin/authors")
@RequiredArgsConstructor
public class AdminAuthorController {

	private final AuthorService authorService;

	// q: part of the name; each row has bookCount
	@GetMapping
	ApiResponse<PageResponse<AuthorResponse>> search(@RequestParam(required = false) String q,
			@PageableDefault(sort = "name") Pageable pageable) {
		return ApiResponse.success(authorService.search(q, pageable));
	}

	@GetMapping("/{id}")
	ApiResponse<AuthorResponse> get(@PathVariable Long id) {
		return ApiResponse.success(authorService.get(id));
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<AuthorResponse> create(@Valid @RequestBody AuthorRequest request) {
		return ApiResponse.success(authorService.create(request));
	}

	@PutMapping("/{id}")
	ApiResponse<AuthorResponse> update(@PathVariable Long id, @Valid @RequestBody AuthorRequest request) {
		return ApiResponse.success(authorService.update(id, request));
	}

	@DeleteMapping("/{id}")
	ApiResponse<Void> delete(@PathVariable Long id) {
		authorService.delete(id);
		return ApiResponse.success();
	}

}
