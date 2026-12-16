package com.library.dto.request.book;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class AuthorRequest {

	@NotBlank(message = "Tên tác giả không được để trống")
	@Size(max = 255, message = "Tên tác giả tối đa 255 ký tự")
	private String name;

	public void setName(String name) {
		this.name = name == null ? null : name.strip().replaceAll("\\s+", " ");
	}

}
