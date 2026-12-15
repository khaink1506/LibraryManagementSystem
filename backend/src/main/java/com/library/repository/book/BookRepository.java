package com.library.repository.book;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.library.entity.Book;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Every stock change is one conditional UPDATE: the check and the write happen atomically in MySQL,
 * so concurrent requests cannot both pass the check. Each returns the number of rows changed (0 = rule violated).
 * flushAutomatically: pending entity changes are written first; clearAutomatically alone would silently drop them.
 */
public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {

	// [author, number of active books], most books first; pattern is an escaped LIKE pattern
	@Query("""
			select b.author, count(b) from Book b where b.active = true and b.author like :pattern escape '\\'
			group by b.author order by count(b) desc, b.author""")
	List<Object[]> findAuthorsPage(@Param("pattern") String pattern, Pageable page);

	default List<Object[]> findAuthors(String pattern) {
		return findAuthorsPage(pattern, PageRequest.of(0, 20));
	}

	// one row: [min year, max year] of active books
	@Query("select min(b.publishedYear), max(b.publishedYear) from Book b where b.active = true")
	List<Object[]> findYearRange();

	// a desk checkout counts towards "most popular"
	@Modifying
	@Query(nativeQuery = true, value = "update books set loan_count = loan_count + 1 where id = :id")
	void incrementLoanCount(@Param("id") Long id);

	// native: the reservation entity lives in another package that already depends on this one
	@Query(nativeQuery = true, value = "select count(*) from reservations where book_id = :id and status = 'WAITING'")
	int countWaiting(@Param("id") Long id);

	// ids of the active books borrowed most since `since`, most borrowed first
	@Query(nativeQuery = true, value = """
			select l.book_id from loans l join books b on b.id = l.book_id
			where b.active = true and l.borrowed_at >= :since
			group by l.book_id order by count(*) desc, l.book_id limit :limit""")
	List<Long> findMostBorrowedSince(@Param("since") Instant since, @Param("limit") int limit);

	// the new total must still cover copies that are lent out or on hold; the difference goes to available
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies + (:total - b.totalCopies), b.totalCopies = :total
			where b.id = :id and :total >= b.totalCopies - b.availableCopies""")
	int changeTotalCopies(@Param("id") Long id, @Param("total") int total);

	// hide only when no copy is lent out or on hold and nobody is waiting in the queue
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.active = false
			where b.id = :id and b.availableCopies = b.totalCopies and b.onHoldCopies = 0
			and not exists (select r.id from Reservation r where r.bookId = b.id and r.status = com.library.enums.ReservationStatus.WAITING)""")
	int deactivateIfUnused(@Param("id") Long id);

	// shelf -> hold for a reader; only for books still in the catalog
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies - 1, b.onHoldCopies = b.onHoldCopies + 1
			where b.id = :id and b.availableCopies > 0 and b.active = true""")
	int holdCopy(@Param("id") Long id);

	// hold -> shelf, when a held copy is not claimed (cancelled or expired) and nobody else is waiting
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies + 1, b.onHoldCopies = b.onHoldCopies - 1
			where b.id = :id and b.onHoldCopies > 0""")
	int returnHeldCopyToShelf(@Param("id") Long id);

	// hold -> borrowed: the reader collects the copy that was set aside for them
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update Book b set b.onHoldCopies = b.onHoldCopies - 1 where b.id = :id and b.onHoldCopies > 0")
	int lendHeldCopy(@Param("id") Long id);

	// shelf -> borrowed: walk-in loan without a reservation
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies - 1
			where b.id = :id and b.availableCopies > 0 and b.active = true""")
	int lendShelfCopy(@Param("id") Long id);

	// borrowed -> hold: a returned copy goes straight to the next reader in the queue
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.onHoldCopies = b.onHoldCopies + 1
			where b.id = :id and b.totalCopies - b.availableCopies - b.onHoldCopies > 0""")
	int holdReturnedCopy(@Param("id") Long id);

	// borrowed -> shelf: a returned copy nobody is waiting for
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies + 1
			where b.id = :id and b.totalCopies - b.availableCopies - b.onHoldCopies > 0""")
	int shelveReturnedCopy(@Param("id") Long id);

	// borrowed -> gone: a copy reported lost on return leaves the stock instead of coming back
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.totalCopies = b.totalCopies - 1
			where b.id = :id and b.totalCopies - b.availableCopies - b.onHoldCopies > 0""")
	int writeOffLentCopy(@Param("id") Long id);

	// recomputed from all visible reviews in one statement: two reviews saved at once cannot leave a stale average,
	// and a review hidden by an admin no longer counts
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query(nativeQuery = true, value = """
			update books set
			avg_rating = coalesce((select avg(r.rating) from reviews r where r.book_id = :id and r.hidden = false), 0),
			review_count = (select count(*) from reviews r where r.book_id = :id and r.hidden = false)
			where id = :id""")
	int refreshRating(@Param("id") Long id);

	// SELECT ... FOR UPDATE on the book row: every queue/stock change of one book runs one after the other
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select b from Book b where b.id = :id")
	Optional<Book> findByIdForUpdate(@Param("id") Long id);

	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update Book b set b.active = true where b.id = :id")
	int activate(@Param("id") Long id);

}
