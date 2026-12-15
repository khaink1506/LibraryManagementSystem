package com.library.dto.request.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

/**
 * @param userId the reader being served at the desk (the librarian doing it comes from the token)
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutRequest {

	@NotNull(message = "Chưa chọn bạn đọc")
	private Long userId;

	@NotNull(message = "Chưa chọn sách")
	private Long bookId;
}
