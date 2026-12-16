package com.library.service.book.impl;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.request.book.AuthorRequest;
import com.library.dto.response.book.AuthorCount;
import com.library.dto.response.book.AuthorResponse;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Author;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.AuthorRepository;
import com.library.repository.book.BookSpecifications;
import com.library.service.book.AuthorService;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthorServiceImpl implements AuthorService {

	private final AuthorRepository authors;
	private final ModelMapper modelMapper;

	@Transactional(readOnly = true)
	@Override
	public PageResponse<AuthorResponse> search(String q, Pageable pageable) {
		Page<Author> page = authors.search(pattern(q), pageable);
		Map<Long, Long> counts = authors.countBooks(page.map(Author::getId).toList())
			.stream()
			.collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));
		return PageResponse.from(page.map(author -> {
			AuthorResponse response = toResponse(author);
			response.setBookCount(counts.getOrDefault(author.getId(), 0L));
			return response;
		}));
	}

	@Transactional(readOnly = true)
	@Override
	public AuthorResponse get(Long id) {
		Author author = find(id);
		AuthorResponse response = toResponse(author);
		response.setBookCount(authors.countBooks(List.of(id)).stream().mapToLong(row -> (Long) row[1]).sum());
		return response;
	}

	@Transactional
	@Override
	public AuthorResponse create(AuthorRequest request) {
		return toResponse(saveName(new Author(request.getName())));
	}

	@Transactional
	@Override
	public AuthorResponse update(Long id, AuthorRequest request) {
		Author author = find(id);
		author.setName(request.getName());
		saveName(author);
		authors.refreshBookAuthorText(id);
		return get(id);
	}

	@Transactional
	@Override
	public void delete(Long id) {
		authors.delete(find(id));
		try {
			authors.flush();
		}
		catch (DataIntegrityViolationException ex) {
			// fk_book_authors_author (ON DELETE RESTRICT): the author still has books
			throw new BusinessException(ErrorCode.AUTHOR_IN_USE);
		}
	}

	@Transactional
	@Override
	public List<Author> findOrCreate(List<String> names) {
		// keyed by id, so "Tô Hoài" and "to hoai" (one row under the collation) are linked once
		Map<Long, Author> found = new LinkedHashMap<>();
		for (String name : names) {
			Author author = authors.findByName(name).orElseGet(() -> authors.saveAndFlush(new Author(name)));
			found.putIfAbsent(author.getId(), author);
		}
		return new ArrayList<>(found.values());
	}

	@Transactional(readOnly = true)
	@Override
	public List<AuthorResponse> findAllById(List<Long> ids) {
		Map<Long, Author> byId = authors.findAllById(ids).stream().collect(Collectors.toMap(Author::getId, Function.identity()));
		return ids.stream().map(byId::get).map(this::toResponse).toList();
	}

	@Transactional(readOnly = true)
	@Override
	public List<AuthorCount> withActiveBooks(String q) {
		return authors.findWithActiveBooks(pattern(q))
			.stream()
			.map(row -> new AuthorCount((String) row[0], ((Number) row[1]).intValue()))
			.toList();
	}

	private Author saveName(Author author) {
		try {
			return authors.saveAndFlush(author);
		}
		catch (DataIntegrityViolationException ex) {
			// uk_authors_name, compared like the column collation (case and accents ignored)
			throw new BusinessException(ErrorCode.AUTHOR_NAME_TAKEN);
		}
	}

	private Author find(Long id) {
		return authors.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	private AuthorResponse toResponse(Author author) {
		return modelMapper.map(author, AuthorResponse.class);
	}

	private static String pattern(String q) {
		return "%" + (q == null ? "" : BookSpecifications.escapeLike(q.strip())) + "%";
	}

}
