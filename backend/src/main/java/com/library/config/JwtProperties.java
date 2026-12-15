package com.library.config;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param refreshTokenTtl lifetime of the opaque refresh token (not a JWT, but issued together with it)
 */
@ConfigurationProperties("app.jwt")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JwtProperties {

	private String secret;
	private Duration accessTokenTtl;
	private Duration refreshTokenTtl;
}
