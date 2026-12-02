package com.library.membership.dto;

import jakarta.validation.constraints.NotNull;

public record AssignPlanRequest(@NotNull(message = "Chưa chọn gói") Long planId) {
}
