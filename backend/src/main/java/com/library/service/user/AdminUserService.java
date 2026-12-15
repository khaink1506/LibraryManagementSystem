package com.library.service.user;

import com.library.dto.response.user.AdminUserRow;
import com.library.dto.response.common.PageResponse;
import com.library.enums.Role;
import com.library.enums.UserStatus;
import org.springframework.data.domain.Pageable;

public interface AdminUserService {

	PageResponse<AdminUserRow> search(String q, Role role, UserStatus status, Pageable pageable);

	AdminUserRow setEnabled(Long userId, boolean enabled, Long actingUserId);

}
