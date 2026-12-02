package com.library.reservation.dto;

import jakarta.validation.constraints.NotNull;

public record ReserveRequest(@NotNull(message = "Chưa chọn sách") Long bookId) {
}
