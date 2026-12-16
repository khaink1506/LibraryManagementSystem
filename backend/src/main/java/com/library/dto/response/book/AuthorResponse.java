package com.library.dto.response.book;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** @param bookCount only in the admin author list (books linked, hidden ones included) */
@JsonInclude(JsonInclude.Include.NON_NULL)
@Getter
@Setter
@NoArgsConstructor
public class AuthorResponse {

	private Long id;
	private String name;
	private Long bookCount;

}
