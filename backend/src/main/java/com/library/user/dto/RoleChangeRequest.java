package com.library.user.dto;

import com.library.user.Role;
import jakarta.validation.constraints.NotNull;

public record RoleChangeRequest(@NotNull(message = "Chưa chọn vai trò") Role role) {
}
