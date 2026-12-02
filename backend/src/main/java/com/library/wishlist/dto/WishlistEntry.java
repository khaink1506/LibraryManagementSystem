package com.library.wishlist.dto;

import com.library.book.dto.BookSummaryResponse;

// notifyWhenAvailable: "Báo khi có sách" is on for this book ("notify" is taken by Object.notify())
public record WishlistEntry(BookSummaryResponse book, boolean notifyWhenAvailable) {
}
