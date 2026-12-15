package com.library.service.book.impl;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

/**
 * Published inside the transaction whenever copies may have been added to the shelf (stock raised, book restored),
 * so the reservation queue can claim them first. An event keeps the book module from depending on reservations.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ShelfCopiesAdded {

	private Long bookId;
}
