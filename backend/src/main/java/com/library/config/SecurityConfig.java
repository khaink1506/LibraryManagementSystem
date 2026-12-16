package com.library.config;

import com.library.security.JwtAuthenticationFilter;
import com.library.security.JwtService;
import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.Customizer;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.access.hierarchicalroles.RoleHierarchy;
import org.springframework.security.access.hierarchicalroles.RoleHierarchyImpl;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

@Configuration
@EnableConfigurationProperties({ JwtProperties.class, LoanProperties.class })
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService,
			@Qualifier("handlerExceptionResolver") HandlerExceptionResolver resolver) throws Exception {
		// security errors happen before the DispatcherServlet; forward them to GlobalExceptionHandler for one error shape
		AuthenticationEntryPoint toErrorHandler = (request, response, ex) -> resolver.resolveException(request, response, null, ex);
		http
			// uses the corsConfigurationSource bean below
			.cors(Customizer.withDefaults())
			// stateless Bearer-token API: no session cookie for CSRF to abuse (refresh cookie gets SameSite=Strict in 4.1d)
			.csrf(AbstractHttpConfigurer::disable)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.authorizeHttpRequests(auth -> auth
				// the only auth endpoint that needs a signed-in user; must come before the permitAll below
				.requestMatchers("/api/auth/change-password").authenticated()
				.requestMatchers("/api/auth/**", "/error").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/genres/**", "/api/books/**", "/api/avatars/*", "/api/covers/*").permitAll()
				// author management is shared with librarians; must come before the ADMIN-only rule below
				.requestMatchers("/api/admin/authors/**").hasRole("LIBRARIAN")
				.requestMatchers("/api/admin/**").hasRole("ADMIN")
				.requestMatchers("/api/desk/**").hasRole("LIBRARIAN")
				.anyRequest().authenticated())
			// forged or expired Bearer token -> 401 through the same entry point
			.addFilterBefore(new JwtAuthenticationFilter(jwtService, toErrorHandler), UsernamePasswordAuthenticationFilter.class)
			.exceptionHandling(errors -> errors
				.authenticationEntryPoint(toErrorHandler)
				.accessDeniedHandler((request, response, ex) -> resolver.resolveException(request, response, null, ex)));
		return http.build();
	}

	// Only for a frontend served from another origin; the Vite/nginx proxy is same-origin and needs none.
	// Nothing is registered when the list is empty, so requests behave exactly as without CORS support.
	@Bean
	CorsConfigurationSource corsConfigurationSource(@Value("${app.cors.allowed-origins:}") List<String> allowedOrigins) {
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		if (allowedOrigins.isEmpty()) {
			return source;
		}
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(allowedOrigins);
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
		// the refresh token is an HttpOnly cookie; allowed only because the origins are an explicit list, never "*"
		config.setAllowCredentials(true);
		source.registerCorsConfiguration("/api/**", config);
		return source;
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
