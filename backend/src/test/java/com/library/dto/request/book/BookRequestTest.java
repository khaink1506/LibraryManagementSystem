package com.library.dto.request.book;

import static org.junit.jupiter.api.Assertions.assertEquals;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

class BookRequestTest {

	private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

	@Test
	void coverUrlAcceptsOnlyKnownForms() {
		assertEquals(0, errors(null));
		assertEquals(0, errors("https://example.com/a.jpg"));
		assertEquals(0, errors("/api/covers/0123456789abcdef0123456789abcdef.png"));
		assertEquals(0, errors("/seed-covers/9780743273565.jpg"));
		assertEquals(1, errors("/seed-covers/../x.jpg"));
		assertEquals(1, errors("javascript:alert(1)"));
	}

	@Test
	void coverUrlBoundaries() {
		assertEquals(0, errors(""));
		assertEquals(0, errors("   "));
		assertEquals(0, errors("  /seed-covers/9780743273565.jpg  "));
		// the old Open Library link stays valid: books edited before the seed reruns can still be saved
		assertEquals(0, errors("https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg?default=false"));
		assertEquals(0, errors("https://a.io/" + "x".repeat(487)));
		assertEquals(1, errors("https://a.io/" + "x".repeat(488)));
	}

	@Test
	void coverUrlRejectsMalformedPaths() {
		for (String bad : new String[] {
				"/seed-covers/978074327356.jpg", "/seed-covers/97807432735650.jpg", "/seed-covers/.jpg",
				"/seed-covers/978074327356X.jpg", "/seed-covers/9780743273565.png", "/seed-covers/9780743273565.JPG",
				"/seed-covers/9780743273565.jpg?x=1", "/seed-covers/9780743273565.jpg/..",
				"/seed-covers/a/9780743273565.jpg", "seed-covers/9780743273565.jpg",
				"//evil.example/seed-covers/9780743273565.jpg", "/seed-covers/%2e%2e/9780743273565.jpg",
				"data:image/png;base64,AAAA", "file:///etc/passwd", "http://", "https://a b.jpg" }) {
			assertEquals(1, errors(bad), bad);
		}
	}

	private int errors(String coverUrl) {
		BookRequest request = new BookRequest();
		request.setCoverUrl(coverUrl);
		return validator.validateProperty(request, "coverUrl").size();
	}
}
