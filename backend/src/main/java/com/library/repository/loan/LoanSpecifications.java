package com.library.repository.loan;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.library.entity.Book;
import com.library.entity.Loan;
import com.library.entity.User;
import com.library.enums.LoanStatus;
import com.library.enums.LoanTab;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

/**
 * The desk loan list's filters, combined with AND; a filter that is not given adds no condition.
 */
public final class LoanSpecifications {

	private LoanSpecifications() {
	}

	/**
	 * @param today the library's current day, for the derived OVERDUE tab
	 * @param borrowedFrom start of the first borrowed day (inclusive), null = open
	 * @param borrowedUntil start of the day after the last borrowed day (exclusive), null = open
	 */
	public static Specification<Loan> matching(LoanTab tab, Long userId, String q, Instant borrowedFrom, Instant borrowedUntil,
			LocalDate today) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			if (userId != null) {
				predicates.add(cb.equal(root.get("userId"), userId));
			}
			switch (tab == null ? LoanTab.ALL : tab) {
				// ACTIVE = still out, overdue ones included; OVERDUE narrows it to those past their due date
				case ACTIVE -> predicates.add(cb.equal(root.get("status"), LoanStatus.ACTIVE));
				case OVERDUE -> {
					predicates.add(cb.equal(root.get("status"), LoanStatus.ACTIVE));
					predicates.add(cb.lessThan(root.get("dueDate"), today));
				}
				case RETURNED -> predicates.add(cb.equal(root.get("status"), LoanStatus.RETURNED));
				case ALL -> {
					// every status: no condition
				}
			}
			if (borrowedFrom != null) {
				predicates.add(cb.greaterThanOrEqualTo(root.get("borrowedAt"), borrowedFrom));
			}
			if (borrowedUntil != null) {
				predicates.add(cb.lessThan(root.get("borrowedAt"), borrowedUntil));
			}
			if (q != null && !q.isBlank()) {
				String pattern = "%" + escapeLike(q.strip()) + "%";
				// loans keep plain ids, so match readers and books through subqueries instead of joins
				Subquery<Long> readers = query.subquery(Long.class);
				Root<User> user = readers.from(User.class);
				readers.select(user.get("id"))
					.where(cb.or(cb.like(user.get("fullName"), pattern, '\\'), cb.like(user.get("email"), pattern, '\\')));
				Subquery<Long> titles = query.subquery(Long.class);
				Root<Book> book = titles.from(Book.class);
				titles.select(book.get("id"))
					.where(cb.or(cb.like(book.get("title"), pattern, '\\'), cb.like(book.get("author"), pattern, '\\')));
				predicates.add(cb.or(root.get("userId").in(readers), root.get("bookId").in(titles)));
			}
			return cb.and(predicates.toArray(Predicate[]::new));
		};
	}

	// % and _ typed by the user are matched literally
	private static String escapeLike(String text) {
		return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
