package com.library.genre.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * @param parentId null for a root genre
 * @param active null means true
 */
public record GenreRequest(
		@NotBlank(message = "Tên thể loại không được để trống")
		@Size(max = 100, message = "Tên thể loại tối đa 100 ký tự")
		String name,

		Long parentId,

		@Size(max = 500, message = "Mô tả tối đa 500 ký tự")
		String description,

		@Size(max = 40, message = "Tên icon tối đa 40 ký tự")
		@Pattern(regexp = "[a-z0-9-]+", message = "Tên icon không hợp lệ")
		String icon,

		@Pattern(regexp = "#[0-9A-Fa-f]{6}", message = "Màu phải có dạng #RRGGBB")
		String color,

		Boolean active) {

	public GenreRequest {
		name = name == null ? null : name.strip();
		description = description == null || description.isBlank() ? null : description.strip();
		icon = icon == null || icon.isBlank() ? null : icon;
		color = color == null || color.isBlank() ? null : color.toUpperCase();
		active = active == null || active;
	}

}
