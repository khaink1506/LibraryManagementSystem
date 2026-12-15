package com.library.dto.request.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotifyRequest {

	@NotNull(message = "Thiếu trạng thái bật/tắt")
	private Boolean enabled;
}
