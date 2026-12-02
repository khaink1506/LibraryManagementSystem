package com.library.wishlist.dto;

import jakarta.validation.constraints.NotNull;

public record NotifyRequest(@NotNull(message = "Thiếu trạng thái bật/tắt") Boolean enabled) {
}
