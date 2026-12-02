package com.library.loan.dto;

import jakarta.validation.constraints.NotNull;

/**
 * @param userId the reader being served at the desk (the librarian doing it comes from the token)
 */
public record CheckoutRequest(
		@NotNull(message = "Chưa chọn bạn đọc") Long userId,
		@NotNull(message = "Chưa chọn sách") Long bookId) {
}
