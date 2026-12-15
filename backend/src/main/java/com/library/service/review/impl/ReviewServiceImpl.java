package com.library.service.review.impl;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.dto.request.review.ReviewRequest;
import com.library.dto.response.review.HelpfulVote;
import com.library.dto.response.review.MyReviewStatus;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.review.RatingSummary;
import com.library.dto.response.review.ReviewResponse;
import com.library.entity.Review;
import com.library.entity.User;
import com.library.enums.LoanStatus;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.book.BookRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.review.ReviewRepository;
import com.library.repository.user.UserRepository;
import com.library.service.review.ReviewService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewServiceImpl implements ReviewService {

	private final ReviewRepository reviews;
	private final LoanRepository loans;
	private final BookRepository books;
	private final UserRepository users;

	public ReviewServiceImpl(ReviewRepository reviews, LoanRepository loans, BookRepository books, UserRepository users) {
		this.reviews = reviews;
		this.loans = loans;
		this.books = books;
		this.users = users;
	}

	/**
	 * Visible reviews only (hidden ones are moderated away).
	 *
	 * @param viewerId the signed-in reader, or null for a visitor; used only to fill votedByMe / reportedByMe
	 */
	@Transactional(readOnly = true)
	@Override
	public PageResponse<ReviewResponse> forBook(Long bookId, Long viewerId, Pageable pageable) {
		Page<Review> page = reviews.findByBookIdAndHiddenFalse(bookId, pageable);
		Map<Long, User> authors = users.findAllById(page.map(Review::getUserId).toSet())
			.stream()
			.collect(Collectors.toMap(User::getId, Function.identity()));
		List<Long> ids = page.map(Review::getId).toList();
		Set<Long> voted = viewerId == null || page.isEmpty() ? Set.of() : new HashSet<>(reviews.findVotedReviewIds(viewerId, ids));
		Set<Long> reported = viewerId == null || page.isEmpty() ? Set.of() : new HashSet<>(reviews.findReportedReviewIds(viewerId, ids));
		return PageResponse.from(page.map(review -> toResponse(review, authors.get(review.getUserId()), voted.contains(review.getId()),
				reported.contains(review.getId()))));
	}

	/**
	 * A reader flags another reader's visible review for the admin. Reporting the same review twice changes nothing
	 * (one report per reader per review).
	 */
	@Transactional
	@Override
	public void report(Long userId, Long reviewId, String reason) {
		Review review = visible(reviewId);
		if (review.getUserId().equals(userId)) {
			throw new BusinessException(ErrorCode.CANNOT_REPORT_OWN_REVIEW);
		}
		reviews.addReport(reviewId, userId, reason.strip());
	}

	@Transactional(readOnly = true)
	@Override
	public RatingSummary ratingSummary(Long bookId) {
		Long[] counts = { 0L, 0L, 0L, 0L, 0L };
		for (Object[] row : reviews.countByRating(bookId)) {
			counts[((Number) row[0]).intValue() - 1] = ((Number) row[1]).longValue();
		}
		return new RatingSummary(List.of(counts));
	}

	@Transactional(readOnly = true)
	@Override
	public MyReviewStatus myStatus(Long userId, Long bookId) {
		return reviews.findByUserIdAndBookId(userId, bookId)
			.map(review -> new MyReviewStatus(true, toResponse(review, users.findById(userId).orElseThrow(), false, false)))
			.orElseGet(() -> new MyReviewStatus(hasReadIt(userId, bookId), null));
	}

	/** Marks (helpful = true) or unmarks a review as helpful; repeating the same call changes nothing. */
	@Transactional
	@Override
	public HelpfulVote vote(Long userId, Long reviewId, boolean helpful) {
		Review review = visible(reviewId);
		if (review.getUserId().equals(userId)) {
			throw new BusinessException(ErrorCode.CANNOT_VOTE_OWN_REVIEW);
		}
		int changed = helpful ? reviews.addVote(reviewId, userId) : reviews.removeVote(reviewId, userId);
		if (changed == 1) {
			reviews.shiftHelpfulCount(reviewId, helpful ? 1 : -1);
		}
		return new HelpfulVote(reviews.helpfulCount(reviewId), helpful);
	}

	/** Only readers who borrowed and returned the book may review it, once. */
	@Transactional
	@Override
	public ReviewResponse create(Long userId, Long bookId, ReviewRequest request) {
		if (!books.existsById(bookId)) {
			throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
		}
		if (!hasReadIt(userId, bookId)) {
			throw new BusinessException(ErrorCode.REVIEW_NOT_ALLOWED);
		}
		if (reviews.existsByUserIdAndBookId(userId, bookId)) {
			throw new BusinessException(ErrorCode.ALREADY_REVIEWED);
		}
		Review review;
		try {
			review = reviews.saveAndFlush(new Review(userId, bookId, request.getRating(), clean(request.getComment())));
		}
		catch (DataIntegrityViolationException ex) {
			throw new BusinessException(ErrorCode.ALREADY_REVIEWED); // a double submit raced past the check above
		}
		books.refreshRating(bookId);
		return toResponse(review, users.findById(userId).orElseThrow(), false, false);
	}

	@Transactional
	@Override
	public ReviewResponse update(Long userId, Long reviewId, ReviewRequest request) {
		Review review = owned(userId, reviewId);
		review.edit(request.getRating(), clean(request.getComment()));
		reviews.flush();
		books.refreshRating(review.getBookId());
		return toResponse(review, users.findById(userId).orElseThrow(), false, false);
	}

	@Transactional
	@Override
	public void delete(Long userId, Long reviewId) {
		Review review = owned(userId, reviewId);
		reviews.delete(review);
		reviews.flush();
		books.refreshRating(review.getBookId());
	}

	private boolean hasReadIt(Long userId, Long bookId) {
		return loans.existsByUserIdAndBookIdAndStatus(userId, bookId, LoanStatus.RETURNED);
	}

	// a hidden review looks like a missing one to other readers
	private Review visible(Long reviewId) {
		return reviews.findById(reviewId)
			.filter(review -> !review.isHidden())
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	// someone else's review looks like a missing one
	private Review owned(Long userId, Long reviewId) {
		return reviews.findById(reviewId)
			.filter(review -> review.getUserId().equals(userId))
			.orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	private static String clean(String comment) {
		return comment == null || comment.isBlank() ? null : comment.trim();
	}

	private static ReviewResponse toResponse(Review review, User author, boolean votedByMe, boolean reportedByMe) {
		return new ReviewResponse(review.getId(), review.getUserId(), author == null ? null : author.getFullName(),
				review.getBookId(), review.getRating(), review.getComment(), review.getHelpfulCount(), votedByMe, reportedByMe,
				review.isHidden(), review.getCreatedAt(), review.getUpdatedAt());
	}

}
