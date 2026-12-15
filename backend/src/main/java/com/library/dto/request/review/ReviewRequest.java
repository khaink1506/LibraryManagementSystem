package com.library.dto.request.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReviewRequest {

	@NotNull(message = "Hãy chọn số sao")
	@Min(value = 1, message = "Từ 1 đến 5 sao")
	@Max(value = 5, message = "Từ 1 đến 5 sao")
	private Integer rating;

	@Size(max = 2000, message = "Tối đa 2000 ký tự")
	private String comment;
}
