package com.library.service.book;

import java.util.List;

import com.library.dto.request.book.AuthorRequest;
import com.library.dto.response.book.AuthorCount;
import com.library.dto.response.book.AuthorResponse;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Author;
import org.springframework.data.domain.Pageable;

public interface AuthorService {

	/** @param q part of the name, or null for all */
	PageResponse<AuthorResponse> search(String q, Pageable pageable);

	AuthorResponse get(Long id);

	AuthorResponse create(AuthorRequest request);

	/** A rename also rewrites the author text shown on each of the author's books. */
	AuthorResponse update(Long id, AuthorRequest request);

	/** Only an author without books can be deleted. */
	void delete(Long id);

	/**
	 * The authors with these names, in this order, creating the ones that do not exist yet. Names equal under the
	 * column collation (case, accents) are one author, so repeats collapse to the first.
	 */
	List<Author> findOrCreate(List<String> names);

	/** In the order of the ids. */
	List<AuthorResponse> findAllById(List<Long> ids);

	/** Up to 20 authors of active books whose name contains q, with their number of active books. */
	List<AuthorCount> withActiveBooks(String q);

}
