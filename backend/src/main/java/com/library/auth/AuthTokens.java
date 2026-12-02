package com.library.auth;

import com.library.auth.dto.LoginResponse;

/**
 * What a successful login/refresh produces: the JSON body, and the raw refresh token the controller puts in a cookie.
 */
record AuthTokens(LoginResponse body, String refreshToken, boolean persistent) {
}
