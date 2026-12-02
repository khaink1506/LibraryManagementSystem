package com.library.membership.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * @param code only read on create; codes never change because they identify a plan across environments
 * @param durationDays null = never expires (only allowed for the default plan)
 */
public record PlanRequest(
		@Pattern(regexp = "[A-Z0-9_]{2,30}", message = "Mã gói gồm 2-30 ký tự in hoa, số hoặc _")
		String code,

		@NotBlank(message = "Tên gói không được để trống")
		@Size(max = 100, message = "Tên gói tối đa 100 ký tự")
		String name,

		@Size(max = 1000, message = "Mô tả tối đa 1000 ký tự")
		String description,

		@NotNull(message = "Giá không được để trống")
		@Min(value = 0, message = "Giá không được âm")
		Long priceMinor,

		// null = automatic (12 periods at 20% off)
		@Min(value = 0, message = "Giá năm không được âm")
		Long yearlyPriceMinor,

		@Min(value = 1, message = "Thời hạn ít nhất 1 ngày")
		@Max(value = 3650, message = "Thời hạn tối đa 3650 ngày")
		Integer durationDays,

		@NotNull(message = "Số sách mượn tối đa không được để trống")
		@Min(value = 0, message = "Không được âm")
		@Max(value = 100, message = "Tối đa 100")
		Integer maxActiveLoans,

		@NotNull(message = "Số ngày mượn không được để trống")
		@Min(value = 1, message = "Ít nhất 1 ngày")
		@Max(value = 365, message = "Tối đa 365 ngày")
		Integer loanPeriodDays,

		@NotNull(message = "Số lần gia hạn không được để trống")
		@Min(value = 0, message = "Không được âm")
		@Max(value = 20, message = "Tối đa 20")
		Integer maxRenewals,

		@NotNull(message = "Số sách đặt trước tối đa không được để trống")
		@Min(value = 0, message = "Không được âm")
		@Max(value = 100, message = "Tối đa 100")
		Integer maxActiveReservations,

		boolean active) {

	public PlanRequest {
		name = name == null ? null : name.strip();
		description = description == null || description.isBlank() ? null : description.strip();
	}

	// paying for a year must never cost more than paying 12 periods one by one
	@AssertTrue(message = "Giá năm không được cao hơn 12 lần giá mỗi kỳ")
	boolean isYearlyPriceWithinTwelvePeriods() {
		return yearlyPriceMinor == null || priceMinor == null || yearlyPriceMinor <= priceMinor * 12;
	}

}
