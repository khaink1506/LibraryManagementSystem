package com.library.repository.book;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.library.entity.Book;
import jakarta.persistence.LockModeType;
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

	// one row: [min year, max year] of active books
	@Query("select min(b.publishedYear), max(b.publishedYear) from Book b where b.active = true")
	List<Object[]> findYearRange();

	// a desk checkout counts towards "most popular"
	@Modifying
	@Query(nativeQuery = true, value = "update books set loan_count = loan_count + 1 where id = :id")
	void incrementLoanCount(@Param("id") Long id);

	// ids of the active books borrowed most since `since`, most borrowed first
	@Query(nativeQuery = true, value = """
			select l.book_id from loans l join books b on b.id = l.book_id
			where b.active = true and l.borrowed_at >= :since
			group by l.book_id order by count(*) desc, l.book_id limit :limit""")
	List<Long> findMostBorrowedSince(@Param("since") Instant since, @Param("limit") int limit);

	// the new total must still cover copies that are lent out; the difference goes to available
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies + (:total - b.totalCopies), b.totalCopies = :total
			where b.id = :id and :total >= b.totalCopies - b.availableCopies""")
	int changeTotalCopies(@Param("id") Long id, @Param("total") int total);

	// hide only when no copy is lent out
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.active = false
			where b.id = :id and b.availableCopies = b.totalCopies""")
	int deactivateIfUnused(@Param("id") Long id);

	// shelf -> borrowed
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies - 1
			where b.id = :id and b.availableCopies > 0 and b.active = true""")
	int lendShelfCopy(@Param("id") Long id);

	// borrowed -> shelf: a returned copy
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.availableCopies = b.availableCopies + 1
			where b.id = :id and b.totalCopies - b.availableCopies > 0""")
	int shelveReturnedCopy(@Param("id") Long id);

	// borrowed -> gone: a copy reported lost on return leaves the stock instead of coming back
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("""
			update Book b set b.totalCopies = b.totalCopies - 1
			where b.id = :id and b.totalCopies - b.availableCopies > 0""")
	int writeOffLentCopy(@Param("id") Long id);

	// SELECT ... FOR UPDATE on the book row: every stock change of one book runs one after the other
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select b from Book b where b.id = :id")
	Optional<Book> findByIdForUpdate(@Param("id") Long id);

	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update Book b set b.active = true where b.id = :id")
	int activate(@Param("id") Long id);

}
