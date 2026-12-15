package com.library.repository.review;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.library.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long>, JpaSpecificationExecutor<Review> {

	// the book page: hidden reviews are moderated away
	Page<Review> findByBookIdAndHiddenFalse(Long bookId, Pageable pageable);

	Optional<Review> findByUserIdAndBookId(Long userId, Long bookId);

	boolean existsByUserIdAndBookId(Long userId, Long bookId);

	long countByUserId(Long userId);

	// [rating, count] for each star value that has at least one visible review
	@Query("select r.rating, count(r) from Review r where r.bookId = :bookId and r.hidden = false group by r.rating")
	List<Object[]> countByRating(@Param("bookId") Long bookId);

	// INSERT IGNORE: 1 = new vote, 0 = this reader had already voted (a double click is harmless)
	@Modifying
	@Query(nativeQuery = true, value = "insert ignore into review_votes (review_id, user_id, created_at) values (:reviewId, :userId, now(6))")
	int addVote(@Param("reviewId") Long reviewId, @Param("userId") Long userId);

	@Modifying
	@Query(nativeQuery = true, value = "delete from review_votes where review_id = :reviewId and user_id = :userId")
	int removeVote(@Param("reviewId") Long reviewId, @Param("userId") Long userId);

	// delta is +1 or -1, applied only when addVote/removeVote really changed a row
	@Modifying
	@Query(nativeQuery = true, value = "update reviews set helpful_count = helpful_count + :delta where id = :reviewId")
	void shiftHelpfulCount(@Param("reviewId") Long reviewId, @Param("delta") int delta);

	@Query(nativeQuery = true, value = "select helpful_count from reviews where id = :reviewId")
	int helpfulCount(@Param("reviewId") Long reviewId);

	// INSERT IGNORE: 1 = new report, 0 = this reader had already reported the review (a repeat changes nothing)
	@Modifying
	@Query(nativeQuery = true, value = """
			insert ignore into review_reports (review_id, user_id, reason, created_at) values (:reviewId, :userId, :reason, now(6))""")
	int addReport(@Param("reviewId") Long reviewId, @Param("userId") Long userId, @Param("reason") String reason);

	// which of these reviews the reader has reported
	@Query(nativeQuery = true, value = "select review_id from review_reports where user_id = :userId and review_id in (:reviewIds)")
	List<Long> findReportedReviewIds(@Param("userId") Long userId, @Param("reviewIds") Collection<Long> reviewIds);

	// [reviewId, count] for the reviews among these ids that have reports
	@Query(nativeQuery = true, value = "select review_id, count(*) from review_reports where review_id in (:reviewIds) group by review_id")
	List<Object[]> countReports(@Param("reviewIds") Collection<Long> reviewIds);

	// [reporter name, reason, created_at] of one review, oldest first
	@Query(nativeQuery = true, value = """
			select u.full_name, rr.reason, rr.created_at from review_reports rr join users u on u.id = rr.user_id
			where rr.review_id = :reviewId order by rr.created_at""")
	List<Object[]> findReports(@Param("reviewId") Long reviewId);

	// "Đã xem xét": the admin keeps the review, its reports are cleared
	@Modifying
	@Query(nativeQuery = true, value = "delete from review_reports where review_id = :reviewId")
	int deleteReports(@Param("reviewId") Long reviewId);

	// which of these reviews the reader has marked helpful
	@Query(nativeQuery = true, value = "select review_id from review_votes where user_id = :userId and review_id in (:reviewIds)")
	List<Long> findVotedReviewIds(@Param("userId") Long userId, @Param("reviewIds") Collection<Long> reviewIds);

}
