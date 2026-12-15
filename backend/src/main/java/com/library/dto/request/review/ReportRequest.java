package com.library.dto.request.review;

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
public class ReportRequest {

	@NotBlank(message = "Hãy cho biết lý do báo cáo")
	@Size(max = 300, message = "Lý do tối đa 300 ký tự")
	private String reason;
}
