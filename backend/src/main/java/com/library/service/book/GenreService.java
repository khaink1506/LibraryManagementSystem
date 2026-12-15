package com.library.service.book;

import java.util.Collection;
import java.util.List;
import java.util.Set;

import com.library.dto.request.book.GenreRequest;
import com.library.dto.response.book.GenreResponse;
import com.library.dto.response.book.GenreTreeNode;

public interface GenreService {

	List<GenreTreeNode> tree(boolean includeInactive);

	Set<Long> subtreeIds(Long rootId);

	List<GenreResponse> findAllById(Collection<Long> ids);

	GenreResponse create(GenreRequest request);

	GenreResponse update(Long id, GenreRequest request);

	void delete(Long id);

}
