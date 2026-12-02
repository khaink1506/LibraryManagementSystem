package com.library.fine.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record WaiveRequest(
		@NotBlank(message = "Cần ghi lý do miễn phạt")
		@Size(max = 500, message = "Tối đa 500 ký tự")
		String reason) {
}
