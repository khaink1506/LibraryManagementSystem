package com.library.policy.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PolicyRequest(
		@NotNull(message = "Số ngày giữ sách không được để trống")
		@Min(value = 1, message = "Ít nhất 1 ngày")
		@Max(value = 30, message = "Tối đa 30 ngày")
		Integer holdPeriodDays,
		@NotNull(message = "Tiền phạt mỗi ngày không được để trống")
		@Min(value = 0, message = "Không được âm")
		Long finePerDayMinor,
		@NotNull(message = "Số ngày ân hạn không được để trống")
		@Min(value = 0, message = "Không được âm")
		@Max(value = 30, message = "Tối đa 30 ngày")
		Integer fineGraceDays,
		@NotNull(message = "Mức phạt tối đa không được để trống")
		@Min(value = 0, message = "Không được âm")
		Long fineCapMinor,
		@NotNull(message = "Ngưỡng chặn mượn không được để trống")
		@Min(value = 0, message = "Không được âm")
		Long borrowBlockThresholdMinor) {
}
