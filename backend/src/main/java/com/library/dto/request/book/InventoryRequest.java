package com.library.dto.request.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InventoryRequest {

	@NotNull(message = "Tổng số bản không được để trống")
	@Min(value = 0, message = "Số bản không được âm")
	@Max(value = 10000, message = "Số bản tối đa 10000")
	private Integer totalCopies;
}
