package com.library.service.review.impl;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.response.review.AdminReviewDetail;
import com.library.dto.response.review.AdminReviewRow;
import com.library.dto.response.common.PageResponse;
import com.library.entity.Book;
import com.library.entity.Review;
import com.library.entity.ReviewReport;
import com.library.entity.User;
import com.library.enums.ReviewStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.review.ReviewRepository;
import com.library.repository.user.UserRepository;
import com.library.service.review.AdminReviewService;
import com.library.util.Avatars;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Review moderation for the admin: list every review (hidden ones too), hide/unhide, dismiss reports, delete. Every
 * change that affects what the public sees recomputes the book's rating right away.
 */
@Service
public class AdminReviewServiceImpl implements AdminReviewService {

	private final ReviewRepository reviews;
	private final BookRepository books;
	private final UserRepository users;
	private final LoanRepository loans;

	public AdminReviewServiceImpl(ReviewRepository reviews, BookRepository books, UserRepository users, LoanRepository loans) {
		this.reviews = reviews;
		this.books = books;
		this.users = users;
		this.loans = loans;
	}

	/** @param rating 1..5 or null; q: part of the book title or the author's name / email; newest first by default */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<AdminReviewRow> list(ReviewStatus status, Integer rating, String q, Pageable pageable) {
		Specification<Review> spec = (root, query, cb) -> {
			List<Predicate> where = new ArrayList<>();
			if (status == ReviewStatus.HIDDEN) {
				where.add(cb.isTrue(root.get("hidden")));
			}
			else if (status != null) {
				where.add(cb.isFalse(root.get("hidden")));
				if (status == ReviewStatus.REPORTED) {
					Subquery<Long> reported = query.subquery(Long.class);
					Root<ReviewReport> report = reported.from(ReviewReport.class);
					reported.select(report.get("id").get("reviewId"));
					where.add(root.get("id").in(reported));
				}
			}
			if (rating != null) {
				where.add(cb.equal(root.get("rating"), rating));
			}
			if (q != null && !q.isBlank()) {
				String pattern = "%" + q.strip().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
				Subquery<Long> titles = query.subquery(Long.class);
				Root<Book> book = titles.from(Book.class);
				titles.select(book.get("id")).where(cb.like(cb.lower(book.get("title")), pattern, '\\'));
				Subquery<Long> authors = query.subquery(Long.class);
				Root<User> user = authors.from(User.class);
				authors.select(user.get("id"))
					.where(cb.or(cb.like(cb.lower(user.get("fullName")), pattern, '\\'), cb.like(cb.lower(user.get("email")), pattern, '\\')));
				where.add(cb.or(root.get("bookId").in(titles), root.get("userId").in(authors)));
			}
			return cb.and(where.toArray(Predicate[]::new));
		};
		Page<Review> page = reviews.findAll(spec, pageable);
		Map<Long, AdminReviewRow> rows = rows(page.getContent());
		return PageResponse.from(page.map(review -> rows.get(review.getId())));
	}

	@Transactional(readOnly = true)
	@Override
	public AdminReviewDetail detail(Long id) {
		Review review = find(id);
		List<AdminReviewDetail.Report> reports = reviews.findReports(id)
			.stream()
			.map(row -> new AdminReviewDetail.Report((String) row[0], (String) row[1], utc(row[2])))
			.toList();
		return new AdminReviewDetail(rows(List.of(review)).get(id), reports);
	}

	/** Hidden from the book page and from its rating; the open reports stay on record. */
	@Transactional
	@Override
	public AdminReviewDetail hide(Long id, Long adminId, String reason) {
		Review review = find(id);
		review.hide(adminId, reason, Instant.now());
		reviews.flush();
		books.refreshRating(review.getBookId());
		return detail(id);
	}

	/** Shown again: the admin looked at it and keeps it, so its reports are dismissed too. */
	@Transactional
	@Override
	public AdminReviewDetail unhide(Long id) {
		Review review = find(id);
		review.unhide();
		reviews.flush();
		reviews.deleteReports(id);
		books.refreshRating(review.getBookId());
		return detail(id);
	}

	/** "Đã xem xét": the review stays visible and leaves the reported list. */
	@Transactional
	@Override
	public AdminReviewDetail dismissReports(Long id) {
		find(id);
		reviews.deleteReports(id);
		return detail(id);
	}

	/** Gone for good, with its votes and reports (ON DELETE CASCADE); the author may write a new one. */
	@Transactional
	@Override
	public void delete(Long id) {
		Review review = find(id);
		reviews.delete(review);
		reviews.flush();
		books.refreshRating(review.getBookId());
	}

	// a DATETIME (stored as UTC) from a native query; the driver may hand it back as LocalDateTime or Timestamp
	private static Instant utc(Object value) {
		LocalDateTime local = value instanceof Timestamp timestamp ? timestamp.toLocalDateTime() : (LocalDateTime) value;
		return local.toInstant(ZoneOffset.UTC);
	}

	private Review find(Long id) {
		return reviews.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	// a fixed number of queries for a whole page: books, people (authors and hiding admins), report counts, loans
	private Map<Long, AdminReviewRow> rows(List<Review> list) {
		if (list.isEmpty()) {
			return Map.of();
		}
		Set<Long> bookIds = list.stream().map(Review::getBookId).collect(Collectors.toSet());
		Set<Long> authorIds = list.stream().map(Review::getUserId).collect(Collectors.toSet());
		Set<Long> peopleIds = new HashSet<>(authorIds);
		list.stream().map(Review::getHiddenBy).filter(Objects::nonNull).forEach(peopleIds::add);
		Map<Long, Book> bookById = books.findAllById(bookIds).stream().collect(Collectors.toMap(Book::getId, Function.identity()));
		Map<Long, User> people = users.findAllById(peopleIds).stream().collect(Collectors.toMap(User::getId, Function.identity()));
		Map<Long, Long> reportCounts = reviews.countReports(list.stream().map(Review::getId).toList())
			.stream()
			.collect(Collectors.toMap(row -> ((Number) row[0]).longValue(), row -> ((Number) row[1]).longValue()));
		Set<String> returned = loans.findReturnedPairs(authorIds, bookIds)
			.stream()
			.map(row -> row[0] + ":" + row[1])
			.collect(Collectors.toSet());
		return list.stream().collect(Collectors.toMap(Review::getId, review -> {
			Book book = bookById.get(review.getBookId());
			User author = people.get(review.getUserId());
			User hider = review.getHiddenBy() == null ? null : people.get(review.getHiddenBy());
			return new AdminReviewRow(review.getId(), book.getId(), book.getTitle(), book.getCoverUrl(), author.getId(),
					author.getFullName(), author.getEmail(), Avatars.url(author.getAvatarFile()), review.getRating(),
					review.getComment(), review.getHelpfulCount(), returned.contains(review.getUserId() + ":" + review.getBookId()),
					review.isHidden(), review.getHideReason(), review.getHiddenAt(), hider == null ? null : hider.getFullName(),
					reportCounts.getOrDefault(review.getId(), 0L), review.getCreatedAt(), review.getUpdatedAt());
		}));
	}

}
