package com.library.book;

/**
 * Published inside the transaction whenever copies may have been added to the shelf (stock raised, book restored),
 * so the reservation queue can claim them first. An event keeps the book module from depending on reservations.
 */
public record ShelfCopiesAdded(Long bookId) {
}
