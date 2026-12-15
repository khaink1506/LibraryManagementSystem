package com.library.dto.request.policy;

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
public class PolicyRequest {

	@NotNull(message = "Số ngày giữ sách không được để trống")
	@Min(value = 1, message = "Ít nhất 1 ngày")
	@Max(value = 30, message = "Tối đa 30 ngày")
	private Integer holdPeriodDays;

	@NotNull(message = "Tiền phạt mỗi ngày không được để trống")
	@Min(value = 0, message = "Không được âm")
	private Long finePerDayMinor;

	@NotNull(message = "Số ngày ân hạn không được để trống")
	@Min(value = 0, message = "Không được âm")
	@Max(value = 30, message = "Tối đa 30 ngày")
	private Integer fineGraceDays;

	@NotNull(message = "Mức phạt tối đa không được để trống")
	@Min(value = 0, message = "Không được âm")
	private Long fineCapMinor;

	@NotNull(message = "Ngưỡng chặn mượn không được để trống")
	@Min(value = 0, message = "Không được âm")
	private Long borrowBlockThresholdMinor;
}
