package com.library.dto.request.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WaiveRequest {

	@NotBlank(message = "Cần ghi lý do miễn phạt")
	@Size(max = 500, message = "Tối đa 500 ký tự")
	private String reason;
}
