package com.library.repository.loan;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.library.entity.Reservation;
import com.library.enums.ReservationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

	long countByUserIdAndStatusIn(Long userId, Collection<ReservationStatus> statuses);

	long countByBookIdAndStatus(Long bookId, ReservationStatus status);

	boolean existsByUserIdAndBookIdAndStatusIn(Long userId, Long bookId, Collection<ReservationStatus> statuses);

	boolean existsByBookIdAndStatus(Long bookId, ReservationStatus status);

	// which of these books have at least one reservation in this status (one query for a whole page of loans)
	@Query("select distinct r.bookId from Reservation r where r.bookId in :bookIds and r.status = :status")
	List<Long> findBookIdsWithStatus(@Param("bookIds") Collection<Long> bookIds, @Param("status") ReservationStatus status);

	/** Head of the queue: lowest rank (FIFO unless staff moved someone). */
	Optional<Reservation> findFirstByBookIdAndStatusOrderByQueueRankAsc(Long bookId, ReservationStatus status);

	// neighbours in the queue, for moving a reader up or down one place
	Optional<Reservation> findFirstByBookIdAndStatusAndQueueRankLessThanOrderByQueueRankDesc(Long bookId,
			ReservationStatus status, long queueRank);

	Optional<Reservation> findFirstByBookIdAndStatusAndQueueRankGreaterThanOrderByQueueRankAsc(Long bookId,
			ReservationStatus status, long queueRank);

	// a new reservation goes behind everyone ever queued for the book (caller holds the book row lock)
	@Query("select coalesce(max(r.queueRank), 0) from Reservation r where r.bookId = :bookId")
	long maxQueueRank(@Param("bookId") Long bookId);

	// desk list, one page of books: those with a reservation in these statuses, matching the title/author pattern if given
	@Query(value = """
			select r.bookId from Reservation r join Book b on b.id = r.bookId
			where r.status in :statuses and (:pattern is null or b.title like :pattern escape '\\' or b.author like :pattern escape '\\')
			group by r.bookId, b.title order by b.title, r.bookId""",
			countQuery = """
			select count(distinct r.bookId) from Reservation r join Book b on b.id = r.bookId
			where r.status in :statuses and (:pattern is null or b.title like :pattern escape '\\' or b.author like :pattern escape '\\')""")
	Page<Long> findBookIdsForDesk(@Param("statuses") Collection<ReservationStatus> statuses, @Param("pattern") String pattern,
			Pageable pageable);

	List<Reservation> findByBookIdInAndStatusIn(Collection<Long> bookIds, Collection<ReservationStatus> statuses);

	// [bookId, status, count] of the open reservations of these books
	@Query("""
			select r.bookId, r.status, count(r) from Reservation r
			where r.bookId in :bookIds and r.status in (com.library.enums.ReservationStatus.WAITING, com.library.enums.ReservationStatus.READY)
			group by r.bookId, r.status""")
	List<Object[]> countOpenByBook(@Param("bookIds") Collection<Long> bookIds);

	Page<Reservation> findByUserId(Long userId, Pageable pageable);

	Optional<Reservation> findByUserIdAndBookIdAndStatus(Long userId, Long bookId, ReservationStatus status);

	List<Reservation> findByUserIdAndStatusInOrderByQueuedAtAsc(Long userId, Collection<ReservationStatus> statuses);

	Page<Reservation> findByStatus(ReservationStatus status, Pageable pageable);

	// scalar read: tells which book to lock before the reservation itself is loaded
	@Query("select r.bookId from Reservation r where r.id = :id")
	Optional<Long> findBookIdById(@Param("id") Long id);

	@Query("select r.id from Reservation r where r.status = com.library.enums.ReservationStatus.READY and r.holdExpiresAt <= :now")
	List<Long> findExpiredHoldIds(@Param("now") Instant now);

	// readers ahead of this one in the same book's queue
	@Query("""
			select count(r) from Reservation r
			where r.bookId = :bookId and r.status = com.library.enums.ReservationStatus.WAITING and r.queueRank < :queueRank""")
	long countAhead(@Param("bookId") Long bookId, @Param("queueRank") long queueRank);

}
