package com.library.security;

import java.io.IOException;
import java.util.List;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Reads "Authorization: Bearer ..." and signs the request in as the token's user. The principal is the user id (Long),
 * so controllers take {@code @AuthenticationPrincipal Long userId}. Stateless: the role comes from the token, no
 * database lookup per request.
 *
 * Not a @Component on purpose: Spring Boot would also register it as a plain servlet filter, outside the security chain.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

	private static final String BEARER = "Bearer ";

	private final JwtService jwtService;
	private final AuthenticationEntryPoint entryPoint;

	public JwtAuthenticationFilter(JwtService jwtService, AuthenticationEntryPoint entryPoint) {
		this.jwtService = jwtService;
		this.entryPoint = entryPoint;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String header = request.getHeader(HttpHeaders.AUTHORIZATION);
		if (header == null || !header.startsWith(BEARER)) {
			chain.doFilter(request, response);
			return;
		}
		Long userId;
		String role;
		try {
			Claims claims = jwtService.verify(header.substring(BEARER.length()));
			userId = Long.valueOf(claims.getSubject());
			role = claims.get(JwtService.ROLE_CLAIM, String.class);
		}
		catch (JwtException | IllegalArgumentException ex) {
			// a bad token is a 401 even on public endpoints: the frontend refreshes on 401 instead of silently acting signed out
			SecurityContextHolder.clearContext();
			entryPoint.commence(request, response, new BadCredentialsException("Invalid access token", ex));
			return;
		}
		var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role));
		var authentication = new UsernamePasswordAuthenticationToken(userId, null, authorities);
		SecurityContextHolder.getContext().setAuthentication(authentication);
		chain.doFilter(request, response);
	}

}
