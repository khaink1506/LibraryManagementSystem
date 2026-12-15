package com.library.dto.request.loan;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReserveRequest {

	@NotNull(message = "Chưa chọn sách")
	private Long bookId;
}
