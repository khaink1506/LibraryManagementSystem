package com.library.book.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record InventoryRequest(
		@NotNull(message = "Tổng số bản không được để trống")
		@Min(value = 0, message = "Số bản không được âm")
		@Max(value = 10000, message = "Số bản tối đa 10000")
		Integer totalCopies) {
}
