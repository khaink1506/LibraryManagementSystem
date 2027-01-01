package com.library.service.book.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import com.library.dto.request.book.AuthorRequest;
import com.library.entity.Author;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.AuthorRepository;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.modelmapper.ModelMapper;
import org.springframework.dao.DataIntegrityViolationException;

/** AuthorServiceImpl with a mocked repository, and AuthorRequest validation: no Spring context, no database. */
class AuthorServiceImplTest {

	private final AuthorRepository authors = mock(AuthorRepository.class);
	private final AuthorServiceImpl service = new AuthorServiceImpl(authors, new ModelMapper());

	@Test
	void renameRebuildsTheAuthorTextOfTheBooks() {
		when(authors.findById(1L)).thenReturn(Optional.of(new Author("Nam Cao")));
		when(authors.countBooks(List.of(1L))).thenReturn(List.<Object[]>of(new Object[] { 1L, 2L }));

		var response = service.update(1L, request("Tên mới"));

		assertEquals("Tên mới", response.getName());
		assertEquals(2L, response.getBookCount());
		verify(authors).refreshBookAuthorText(1L);
	}

	@Test
	void takenNameIsReportedOnCreateAndOnRenameWithoutTouchingBooks() {
		when(authors.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("uk_authors_name"));
		when(authors.findById(1L)).thenReturn(Optional.of(new Author("Nam Cao")));

		assertCode(ErrorCode.AUTHOR_NAME_TAKEN, () -> service.create(request("Tô Hoài")));
		assertCode(ErrorCode.AUTHOR_NAME_TAKEN, () -> service.update(1L, request("Tô Hoài")));
		verify(authors, never()).refreshBookAuthorText(any());
	}

	@Test
	void deleteOfAnAuthorWithBooksIsAuthorInUse() {
		when(authors.findById(1L)).thenReturn(Optional.of(new Author("Nam Cao")));
		doThrow(new DataIntegrityViolationException("fk_book_authors_author")).when(authors).flush();

		assertCode(ErrorCode.AUTHOR_IN_USE, () -> service.delete(1L));
	}

	@Test
	void missingAuthorIsNotFound() {
		assertCode(ErrorCode.RESOURCE_NOT_FOUND, () -> service.update(9L, request("x")));
		assertCode(ErrorCode.RESOURCE_NOT_FOUND, () -> service.delete(9L));
	}

	@Test
	void nameIsTrimmedThenMustBeOneTo255Characters() {
		try (var factory = Validation.buildDefaultValidatorFactory()) {
			var validator = factory.getValidator();
			assertEquals("Nam Cao", request("  Nam \t  Cao ").getName());
			assertEquals(0, validator.validate(request("a".repeat(255))).size());
			assertEquals(1, validator.validate(request("a".repeat(256))).size());
			assertEquals(1, validator.validate(request("   ")).size());
			assertEquals(1, validator.validate(request(null)).size());
		}
	}

	private static AuthorRequest request(String name) {
		AuthorRequest request = new AuthorRequest();
		request.setName(name);
		return request;
	}

	private static void assertCode(ErrorCode code, Runnable call) {
		assertEquals(code, assertThrows(BusinessException.class, call::run).getCode());
	}

}
