package com.library.service.book.impl;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.response.book.BookSummaryResponse;
import com.library.dto.response.book.WishlistEntry;
import com.library.entity.Book;
import com.library.entity.WishlistItem;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.book.WishlistRepository;
import com.library.service.book.WishlistService;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** PUT and DELETE are idempotent: repeating them leaves the wishlist the same and never fails. */
@Service
public class WishlistServiceImpl implements WishlistService {

	private final ModelMapper modelMapper;

	private final WishlistRepository items;
	private final BookRepository books;

	public WishlistServiceImpl(WishlistRepository items, BookRepository books, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.items = items;
		this.books = books;
	}

	@Transactional(readOnly = true)
	@Override
	public List<WishlistEntry> list(Long userId) {
		List<WishlistItem> own = items.findByUserIdOrderByCreatedAtDesc(userId);
		Map<Long, Book> found = books.findAllById(own.stream().map(WishlistItem::getBookId).toList())
			.stream()
			.collect(Collectors.toMap(Book::getId, Function.identity()));
		return own.stream() // newest first
			.map(item -> new WishlistEntry(modelMapper.map(found.get(item.getBookId()), BookSummaryResponse.class), item.isNotifyWhenAvailable()))
			.toList();
	}

	@Transactional
	@Override
	public void clear(Long userId) {
		items.deleteAllOfUser(userId);
	}

	@Transactional
	@Override
	public void setNotify(Long userId, Long bookId, boolean enabled) {
		if (items.setNotify(userId, bookId, enabled) == 0) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND); // not in this reader's wishlist
		}
	}

	@Transactional
	@Override
	public void add(Long userId, Long bookId) {
		if (!books.existsById(bookId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		items.addIfAbsent(userId, bookId); // a duplicate (even from a concurrent PUT) is skipped by UNIQUE(user, book)
	}

	@Transactional
	@Override
	public void remove(Long userId, Long bookId) {
		items.deleteItem(userId, bookId);
	}

}
