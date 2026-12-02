package com.library.user.dto;

import jakarta.validation.constraints.NotNull;

// which reminders the notification bell shows
public record NotificationSettings(
		@NotNull(message = "Thiếu cài đặt nhắc hạn trả") Boolean dueReminders,
		@NotNull(message = "Thiếu cài đặt sách đặt đã sẵn sàng") Boolean reservationReady) {
}
