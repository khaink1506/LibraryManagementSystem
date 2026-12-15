package com.library.dto.request.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

// which reminders the notification bell shows
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotificationSettings {

	@NotNull(message = "Thiếu cài đặt nhắc hạn trả")
	private Boolean dueReminders;

	@NotNull(message = "Thiếu cài đặt sách đặt đã sẵn sàng")
	private Boolean reservationReady;
}
