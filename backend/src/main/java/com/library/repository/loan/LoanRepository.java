package com.library.repository.loan;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.library.entity.Loan;
import com.library.enums.LoanStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long>, JpaSpecificationExecutor<Loan> {

	long countByUserIdAndStatus(Long userId, LoanStatus status);

	// [userId, bookId] pairs among these users and books with a returned loan (the review-after-return rule)
	@Query("""
			select distinct l.userId, l.bookId from Loan l
			where l.status = com.library.enums.LoanStatus.RETURNED and l.userId in :userIds and l.bookId in :bookIds""")
	List<Object[]> findReturnedPairs(@Param("userIds") java.util.Collection<Long> userIds,
			@Param("bookIds") java.util.Collection<Long> bookIds);

	// [userId, count] of books still out, for the readers among these ids who have any (admin user list)
	@Query("""
			select l.userId, count(l) from Loan l
			where l.userId in :userIds and l.status = com.library.enums.LoanStatus.ACTIVE group by l.userId""")
	List<Object[]> countActiveByUser(@Param("userIds") java.util.Collection<Long> userIds);

	// "has an overdue loan": ACTIVE with a due date strictly before today
	boolean existsByUserIdAndStatusAndDueDateBefore(Long userId, LoanStatus status, LocalDate today);

	boolean existsByUserIdAndBookIdAndStatus(Long userId, Long bookId, LoanStatus status);

	List<Loan> findByUserIdAndStatusOrderByDueDateAsc(Long userId, LoanStatus status);

	Page<Loan> findByUserId(Long userId, Pageable pageable);

	Page<Loan> findByUserIdAndStatus(Long userId, LoanStatus status, Pageable pageable);

	// scalar reads: tell which rows to lock (user, then book) before the loan itself is loaded
	@Query("select l.bookId from Loan l where l.id = :id")
	Optional<Long> findBookIdById(@Param("id") Long id);

	@Query("select l.userId from Loan l where l.id = :id")
	Optional<Long> findUserIdById(@Param("id") Long id);

}
