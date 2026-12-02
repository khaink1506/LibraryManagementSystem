package com.library.common.security;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.access.hierarchicalroles.RoleHierarchy;
import org.springframework.security.access.hierarchicalroles.RoleHierarchyImpl;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.servlet.HandlerExceptionResolver;

@Configuration
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http,
			@Qualifier("handlerExceptionResolver") HandlerExceptionResolver resolver) throws Exception {
		// security errors happen before the DispatcherServlet; forward them to GlobalExceptionHandler for one error shape
		AuthenticationEntryPoint toErrorHandler = (request, response, ex) -> resolver.resolveException(request, response, null, ex);
		http
			// stateless Bearer-token API: no session cookie for CSRF to abuse (refresh cookie gets SameSite=Strict in 4.1d)
			.csrf(AbstractHttpConfigurer::disable)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.authorizeHttpRequests(auth -> auth
				// the only auth endpoint that needs a signed-in user; must come before the permitAll below
				.requestMatchers("/api/auth/change-password").authenticated()
				.requestMatchers("/api/auth/**", "/error").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/genres/**", "/api/books/**", "/api/plans", "/api/avatars/*", "/api/covers/*").permitAll()
				.requestMatchers("/api/admin/**").hasRole("ADMIN")
				.requestMatchers("/api/desk/**").hasRole("LIBRARIAN")
				.anyRequest().authenticated())
			// missing, forged or expired Bearer token -> 401 through the same entry point
			.oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()).authenticationEntryPoint(toErrorHandler))
			.exceptionHandling(errors -> errors
				.authenticationEntryPoint(toErrorHandler)
				.accessDeniedHandler((request, response, ex) -> resolver.resolveException(request, response, null, ex)));
		return http.build();
	}

	// picked up automatically by hasRole(...) and method security: ADMIN may do everything a LIBRARIAN can, and so on
	@Bean
	static RoleHierarchy roleHierarchy() {
		return RoleHierarchyImpl.withDefaultRolePrefix()
			.role("ADMIN").implies("LIBRARIAN")
			.role("LIBRARIAN").implies("MEMBER")
			.build();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		// stores "{bcrypt}..." so the algorithm can be upgraded later without breaking existing hashes
		return PasswordEncoderFactories.createDelegatingPasswordEncoder();
	}

}
