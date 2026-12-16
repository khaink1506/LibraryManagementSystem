package com.library.dto.request.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

// whether due-date reminders are shown in the bell and emailed
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotificationSettings {

	@NotNull(message = "Thiếu cài đặt nhắc hạn trả")
	private Boolean dueReminders;

}
