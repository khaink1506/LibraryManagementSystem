package com.library.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.library.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.servlet.ModelAndView;

/** The real SecurityConfig filter chain for /api/admin/authors: no database, token checking is mocked. */
class AuthorAccessTest {

	private static AnnotationConfigWebApplicationContext context;

	@Configuration
	@EnableWebSecurity
	static class Beans {

		@Bean
		JwtService jwtService() {
			JwtService jwt = mock(JwtService.class);
			for (String role : new String[] { "MEMBER", "LIBRARIAN", "ADMIN" }) {
				Claims claims = mock(Claims.class);
				when(claims.getSubject()).thenReturn("1");
				when(claims.get("role", String.class)).thenReturn(role);
				when(jwt.verify(role)).thenReturn(claims);
			}
			when(jwt.verify("forged")).thenThrow(new JwtException("forged"));
			return jwt;
		}

		// stands in for GlobalExceptionHandler
		@Bean
		HandlerExceptionResolver handlerExceptionResolver() {
			return (request, response, handler, ex) -> {
				response.setStatus(ex instanceof AuthenticationException ? 401 : 403);
				return new ModelAndView();
			};
		}

	}

	@BeforeAll
	static void start() {
		context = new AnnotationConfigWebApplicationContext();
		context.setServletContext(new MockServletContext());
		context.register(Beans.class, SecurityConfig.class);
		context.refresh();
	}

	@AfterAll
	static void stop() {
		context.close();
	}

	@Test
	void librarianAndAdminGetThroughMemberGuestAndForgedTokenDoNot() throws Exception {
		for (String[] call : new String[][] { { "GET", "/api/admin/authors" }, { "POST", "/api/admin/authors" },
				{ "PUT", "/api/admin/authors/1" }, { "DELETE", "/api/admin/authors/1" } }) {
			assertEquals(200, status(call[0], call[1], "LIBRARIAN"), call[0]);
			assertEquals(200, status(call[0], call[1], "ADMIN"), call[0]);
			assertEquals(403, status(call[0], call[1], "MEMBER"), call[0]);
			assertEquals(401, status(call[0], call[1], null), call[0]);
			assertEquals(401, status(call[0], call[1], "forged"), call[0]);
		}
		// the exception for librarians stays limited to authors
		assertEquals(403, status("GET", "/api/admin/books", "LIBRARIAN"));
	}

	// 200 = the request reached the application
	private static int status(String method, String path, String token) throws Exception {
		MockHttpServletRequest request = new MockHttpServletRequest(method, path);
		if (token != null) {
			request.addHeader("Authorization", "Bearer " + token);
		}
		MockHttpServletResponse response = new MockHttpServletResponse();
		MockFilterChain chain = new MockFilterChain();
		context.getBean("springSecurityFilterChain", Filter.class).doFilter(request, response, chain);
		assertEquals(response.getStatus() == 200, chain.getRequest() != null, method + " " + path);
		return response.getStatus();
	}

}
