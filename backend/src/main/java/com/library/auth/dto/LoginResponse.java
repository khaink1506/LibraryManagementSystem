package com.library.auth.dto;

import com.library.user.dto.UserResponse;

/**
 * @param expiresIn access token lifetime in seconds
 */
public record LoginResponse(String accessToken, long expiresIn, UserResponse user) {
}
