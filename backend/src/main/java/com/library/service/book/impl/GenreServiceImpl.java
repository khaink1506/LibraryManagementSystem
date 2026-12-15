package com.library.service.book.impl;

import java.text.Collator;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.request.book.GenreRequest;
import com.library.dto.response.book.GenreResponse;
import com.library.dto.response.book.GenreTreeNode;
import com.library.entity.Genre;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.GenreRepository;
import com.library.service.book.GenreService;
import org.modelmapper.ModelMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GenreServiceImpl implements GenreService {

	private final ModelMapper modelMapper;

	private static final Comparator<Genre> BY_VIETNAMESE_NAME = Comparator.comparing(Genre::getName,
			Collator.getInstance(Locale.forLanguageTag("vi")));

	private final GenreRepository genres;

	public GenreServiceImpl(GenreRepository genres, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.genres = genres;
	}

	/**
	 * Two queries (genres, genre-book pairs), tree and book counts assembled in memory (no N+1 per level).
	 * Without {@code includeInactive}, an inactive genre is left out together with its whole subtree.
	 */
	@Transactional(readOnly = true)
	@Override
	public List<GenreTreeNode> tree(boolean includeInactive) {
		// HashMap accepts the null key used for root genres (Collectors.groupingBy does not)
		Map<Long, List<Genre>> childrenByParent = new HashMap<>();
		for (Genre genre : genres.findAll()) {
			if (!includeInactive && !genre.isActive()) {
				continue; // its children are then never reached: the tree is walked from the roots down
			}
			childrenByParent.computeIfAbsent(genre.getParentId(), key -> new ArrayList<>()).add(genre);
		}
		Map<Long, Set<Long>> booksByGenre = new HashMap<>();
		for (Object[] pair : genres.findActiveBookGenrePairs()) {
			booksByGenre.computeIfAbsent(((Number) pair[0]).longValue(), key -> new HashSet<>()).add(((Number) pair[1]).longValue());
		}
		return buildLevel(childrenByParent, booksByGenre, null, new HashSet<>());
	}

	/** The genre and all of its descendants; empty if the genre does not exist. */
	@Transactional(readOnly = true)
	@Override
	public Set<Long> subtreeIds(Long rootId) {
		Map<Long, List<Long>> childrenOf = new HashMap<>();
		Set<Long> existing = new HashSet<>();
		for (Genre genre : genres.findAll()) {
			existing.add(genre.getId());
			childrenOf.computeIfAbsent(genre.getParentId(), key -> new ArrayList<>()).add(genre.getId());
		}
		Set<Long> result = new HashSet<>();
		Deque<Long> pending = new ArrayDeque<>();
		if (existing.contains(rootId)) {
			pending.push(rootId);
		}
		while (!pending.isEmpty()) {
			Long id = pending.pop();
			result.add(id);
			childrenOf.getOrDefault(id, List.of()).forEach(pending::push);
		}
		return result;
	}

	@Transactional(readOnly = true)
	@Override
	public List<GenreResponse> findAllById(Collection<Long> ids) {
		return genres.findAllById(ids).stream().sorted(BY_VIETNAMESE_NAME).map(g -> modelMapper.map(g, GenreResponse.class)).toList();
	}

	@Transactional
	@Override
	public GenreResponse create(GenreRequest request) {
		if (request.getParentId() != null && !genres.existsById(request.getParentId())) {
			throw new BusinessException(ErrorCode.GENRE_PARENT_NOT_FOUND);
		}
		Genre genre = new Genre(request.getName(), request.getParentId());
		genre.updateDetails(request.getDescription(), request.getIcon(), request.getColor(), request.getActive());
		return save(genre);
	}

	@Transactional
	@Override
	public GenreResponse update(Long id, GenreRequest request) {
		// shortcut: locks the whole genres table while moving; fine for a few hundred admin-edited rows, use per-subtree locking if it grows large
		Map<Long, Genre> byId = genres.findAllForUpdate().stream().collect(Collectors.toMap(Genre::getId, Function.identity()));
		Genre genre = byId.get(id);
		if (genre == null) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		Long newParentId = request.getParentId();
		if (newParentId != null && !byId.containsKey(newParentId)) {
			throw new BusinessException(ErrorCode.GENRE_PARENT_NOT_FOUND);
		}
		Map<Long, Long> parentOf = new HashMap<>();
		byId.values().forEach(g -> parentOf.put(g.getId(), g.getParentId()));
		if (wouldCreateCycle(parentOf, id, newParentId)) {
			throw new BusinessException(ErrorCode.GENRE_CYCLE);
		}
		genre.update(request.getName(), newParentId);
		genre.updateDetails(request.getDescription(), request.getIcon(), request.getColor(), request.getActive());
		return save(genre);
	}

	@Transactional
	@Override
	public void delete(Long id) {
		if (!genres.existsById(id)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		if (genres.existsByParentId(id)) {
			throw new BusinessException(ErrorCode.GENRE_HAS_CHILDREN);
		}
		try {
			genres.deleteById(id);
			genres.flush();
		}
		catch (DataIntegrityViolationException ex) {
			// FK RESTRICT caught a reference the checks above did not (a child added concurrently, or books from step 4.3)
			throw new BusinessException(ErrorCode.GENRE_IN_USE);
		}
	}

	/**
	 * Moving {@code genreId} under {@code newParentId} creates a cycle if the new parent is the genre itself or one of
	 * its descendants, i.e. if walking up from the new parent reaches the genre.
	 */
	static boolean wouldCreateCycle(Map<Long, Long> parentOf, Long genreId, Long newParentId) {
		for (Long current = newParentId; current != null; current = parentOf.get(current)) {
			if (current.equals(genreId)) {
				return true;
			}
		}
		return false;
	}

	private GenreResponse save(Genre genre) {
		try {
			return modelMapper.map(genres.saveAndFlush(genre), GenreResponse.class);
		}
		catch (DataIntegrityViolationException ex) {
			// UNIQUE(parent_key, name) is the source of truth for duplicate sibling names
			throw new BusinessException(ErrorCode.GENRE_NAME_TAKEN);
		}
	}

	// builds the children of parentId; every book id seen in those subtrees is added to `parentBooks`
	private static List<GenreTreeNode> buildLevel(Map<Long, List<Genre>> childrenByParent, Map<Long, Set<Long>> booksByGenre,
			Long parentId, Set<Long> parentBooks) {
		return childrenByParent.getOrDefault(parentId, List.of()).stream().sorted(BY_VIETNAMESE_NAME).map(genre -> {
			Set<Long> subtreeBooks = new HashSet<>(booksByGenre.getOrDefault(genre.getId(), Set.of()));
			List<GenreTreeNode> children = buildLevel(childrenByParent, booksByGenre, genre.getId(), subtreeBooks);
			parentBooks.addAll(subtreeBooks);
			return new GenreTreeNode(genre.getId(), genre.getName(), genre.getDescription(), genre.getIcon(), genre.getColor(),
					genre.isActive(), subtreeBooks.size(), children);
		}).toList();
	}

}
