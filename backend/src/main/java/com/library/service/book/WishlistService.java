package com.library.service.book;

import java.util.List;

import com.library.dto.response.book.WishlistEntry;

public interface WishlistService {

	List<WishlistEntry> list(Long userId);

	void clear(Long userId);

	void setNotify(Long userId, Long bookId, boolean enabled);

	void add(Long userId, Long bookId);

	void remove(Long userId, Long bookId);

}
