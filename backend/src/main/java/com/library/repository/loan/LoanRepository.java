package com.library.repository.loan;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.library.entity.Loan;
import com.library.enums.LoanStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long>, JpaSpecificationExecutor<Loan> {

	long countByUserIdAndStatus(Long userId, LoanStatus status);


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

	// books still out past their due date (FineAccrualJob, overdue reminders)
	@Query("select l.id from Loan l where l.status = com.library.enums.LoanStatus.ACTIVE and l.dueDate < :today")
	List<Long> findOverdueIds(@Param("today") LocalDate today);

	@Query("select l.id from Loan l where l.status = com.library.enums.LoanStatus.ACTIVE and l.dueDate between :from and :to")
	List<Long> findActiveIdsDueBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

	/**
	 * Records a reminder email; returns 0 when this (loan, kind, day) was already recorded, so it is never sent twice.
	 * INSERT IGNORE, not ON DUPLICATE KEY UPDATE: with Connector/J's default found-rows count the latter returns 1 for a
	 * duplicate too.
	 */
	@Modifying
	@Query(value = """
			INSERT IGNORE INTO loan_email_reminders (loan_id, kind, reminder_date, created_at)
			VALUES (:loanId, :kind, :day, :now)""", nativeQuery = true)
	int markReminded(@Param("loanId") Long loanId, @Param("kind") String kind, @Param("day") LocalDate day,
			@Param("now") Instant now);

}
