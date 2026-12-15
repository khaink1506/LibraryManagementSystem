package com.library.service.auth;

import com.library.entity.RefreshToken;
import com.library.entity.User;

public interface RefreshTokenService {

	String issue(User user, boolean persistent);

	RefreshToken consume(String raw);

	void revokeAll(Long userId);

	boolean isPersistent(String raw);

	void revoke(String raw);

}
