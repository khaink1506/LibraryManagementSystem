package com.library.dto.request.book;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * @param parentId null for a root genre
 * @param active null means true
 */
@Getter
@Setter
@NoArgsConstructor
public class GenreRequest {

	@NotBlank(message = "Tên thể loại không được để trống")
	@Size(max = 100, message = "Tên thể loại tối đa 100 ký tự")
	private String name;

	private Long parentId;

	@Size(max = 500, message = "Mô tả tối đa 500 ký tự")
	private String description;

	@Size(max = 40, message = "Tên icon tối đa 40 ký tự")
	@Pattern(regexp = "[a-z0-9-]+", message = "Tên icon không hợp lệ")
	private String icon;

	@Pattern(regexp = "#[0-9A-Fa-f]{6}", message = "Màu phải có dạng #RRGGBB")
	private String color;

	private Boolean active = true; // default for an absent field: the setter is not called then

	public void setName(String name) {
		name = name == null ? null : name.strip();
		this.name = name;
	}

	public void setDescription(String description) {
		description = description == null || description.isBlank() ? null : description.strip();
		this.description = description;
	}

	public void setIcon(String icon) {
		icon = icon == null || icon.isBlank() ? null : icon;
		this.icon = icon;
	}

	public void setColor(String color) {
		color = color == null || color.isBlank() ? null : color.toUpperCase();
		this.color = color;
	}

	public void setActive(Boolean active) {
		active = active == null || active;
		this.active = active;
	}

}
