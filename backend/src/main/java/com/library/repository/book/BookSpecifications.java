package com.library.repository.book;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import com.library.dto.request.book.BookFilter;
import com.library.entity.Author;
import com.library.entity.Book;
import com.library.enums.BookAvailability;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

/**
 * Optional search filters combined with AND; a filter that is not given adds no condition.
 */
public final class BookSpecifications {

	private BookSpecifications() {
	}

	/** @param genreIds the filter's genres expanded with their descendants; null = no genre filter */
	public static Specification<Book> matching(BookFilter filter, Set<Long> genreIds) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			String q = filter.getQ();
			if (filter.getActive() != null) {
				predicates.add(cb.equal(root.get("active"), filter.getActive()));
			}
			if (filter.getAvailability() == BookAvailability.AVAILABLE) {
				predicates.add(cb.greaterThan(root.get("availableCopies"), 0));
			}
			else if (filter.getAvailability() == BookAvailability.OUT_OF_STOCK) {
				predicates.add(cb.equal(root.get("availableCopies"), 0));
			}
			if (filter.getAuthors() != null && !filter.getAuthors().isEmpty()) {
				// through the author links, so "A" also finds books by "A, B"
				Subquery<Long> withAuthor = query.subquery(Long.class);
				Root<Book> linked = withAuthor.from(Book.class);
				Join<Book, Long> authorId = linked.join("authorIds");
				Root<Author> author = withAuthor.from(Author.class);
				withAuthor.select(linked.get("id"))
					.where(cb.equal(authorId, author.get("id")), author.get("name").in(filter.getAuthors()));
				predicates.add(root.get("id").in(withAuthor));
			}
			if (filter.getYearFrom() != null) {
				predicates.add(cb.greaterThanOrEqualTo(root.get("publishedYear"), filter.getYearFrom()));
			}
			if (filter.getYearTo() != null) {
				predicates.add(cb.lessThanOrEqualTo(root.get("publishedYear"), filter.getYearTo()));
			}
			if (q != null && !q.isBlank()) {
				String pattern = "%" + escapeLike(q.strip()) + "%";
				predicates.add(cb.or(cb.like(root.get("title"), pattern, '\\'), cb.like(root.get("author"), pattern, '\\'),
						cb.like(root.get("isbn"), pattern, '\\')));
			}
			if (genreIds != null) {
				if (genreIds.isEmpty()) {
					return cb.disjunction(); // unknown genre: nothing matches
				}
				// subquery instead of a join, so a book in two matching genres is not returned twice
				Subquery<Long> inGenres = query.subquery(Long.class);
				Root<Book> book = inGenres.from(Book.class);
				Join<Book, Long> genre = book.join("genreIds");
				inGenres.select(book.get("id")).where(genre.in(genreIds));
				predicates.add(root.get("id").in(inGenres));
			}
			return cb.and(predicates.toArray(Predicate[]::new));
		};
	}

	// user input must not act as LIKE wildcards: searching "100%" means the text "100%"
	public static String escapeLike(String value) {
		return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
