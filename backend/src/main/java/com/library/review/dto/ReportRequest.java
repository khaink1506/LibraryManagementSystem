package com.library.review.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReportRequest(
		@NotBlank(message = "Hãy cho biết lý do báo cáo")
		@Size(max = 300, message = "Lý do tối đa 300 ký tự")
		String reason) {
}
