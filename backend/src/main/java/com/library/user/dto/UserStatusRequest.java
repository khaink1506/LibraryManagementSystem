package com.library.user.dto;

import jakarta.validation.constraints.NotNull;

/** @param enabled false blocks the account, true unblocks it */
public record UserStatusRequest(@NotNull(message = "Chưa chọn trạng thái") Boolean enabled) {
}
