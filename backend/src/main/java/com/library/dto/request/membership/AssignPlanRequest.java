package com.library.dto.request.membership;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AssignPlanRequest {

	@NotNull(message = "Chưa chọn gói")
	private Long planId;
}
