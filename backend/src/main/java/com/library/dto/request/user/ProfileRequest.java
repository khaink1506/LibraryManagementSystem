package com.library.dto.request.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// same rules as sign-up for the name and phone (RegisterRequest)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProfileRequest {

	@NotBlank(message = "Họ tên không được để trống")
	@Size(max = 150, message = "Họ tên tối đa 150 ký tự")
	private String fullName;

	@Pattern(regexp = "(0|\\+84)\\d{9}", message = "Số điện thoại không hợp lệ")
	private String phone;

	@Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
	private String address;

	public void setFullName(String fullName) {
		fullName = fullName == null ? null : fullName.strip();
		this.fullName = fullName;
	}

	// "090 123.4567" and "0901234567" are the same number; blank means not given
	public void setPhone(String phone) {
		phone = phone == null ? null : phone.replaceAll("[\\s.-]", "");
		phone = phone == null || phone.isEmpty() ? null : phone;
		this.phone = phone;
	}

	public void setAddress(String address) {
		address = address == null || address.isBlank() ? null : address.strip();
		this.address = address;
	}

}
