package com.library.wishlist;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.book.Book;
import com.library.book.BookMapper;
import com.library.book.BookRepository;
import com.library.wishlist.dto.WishlistEntry;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** PUT and DELETE are idempotent: repeating them leaves the wishlist the same and never fails. */
@Service
public class WishlistService {

	private final WishlistRepository items;
	private final BookRepository books;

	public WishlistService(WishlistRepository items, BookRepository books) {
		this.items = items;
		this.books = books;
	}

	@Transactional(readOnly = true)
	public List<WishlistEntry> list(Long userId) {
		List<WishlistItem> own = items.findByUserIdOrderByCreatedAtDesc(userId);
		Map<Long, Book> found = books.findAllById(own.stream().map(WishlistItem::getBookId).toList())
			.stream()
			.collect(Collectors.toMap(Book::getId, Function.identity()));
		return own.stream() // newest first
			.map(item -> new WishlistEntry(BookMapper.toSummary(found.get(item.getBookId())), item.isNotifyWhenAvailable()))
			.toList();
	}

	@Transactional
	public void clear(Long userId) {
		items.deleteAllOfUser(userId);
	}

	@Transactional
	public void setNotify(Long userId, Long bookId, boolean enabled) {
		if (items.setNotify(userId, bookId, enabled) == 0) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND); // not in this reader's wishlist
		}
	}

	@Transactional
	public void add(Long userId, Long bookId) {
		if (!books.existsById(bookId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		items.addIfAbsent(userId, bookId); // a duplicate (even from a concurrent PUT) is skipped by UNIQUE(user, book)
	}

	@Transactional
	public void remove(Long userId, Long bookId) {
		items.deleteItem(userId, bookId);
	}

}
