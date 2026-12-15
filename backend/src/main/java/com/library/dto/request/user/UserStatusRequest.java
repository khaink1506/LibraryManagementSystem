package com.library.dto.request.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

/** @param enabled false blocks the account, true unblocks it */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UserStatusRequest {

	@NotNull(message = "Chưa chọn trạng thái")
	private Boolean enabled;
}
