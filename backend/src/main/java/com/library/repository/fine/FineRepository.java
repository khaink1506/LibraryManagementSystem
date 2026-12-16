package com.library.repository.fine;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.library.entity.Fine;
import com.library.enums.FineStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FineRepository extends JpaRepository<Fine, Long> {

	List<Fine> findByUserIdOrderByCreatedAtDesc(Long userId);

	List<Fine> findByLoanIdIn(Collection<Long> loanIds);

	Optional<Fine> findByLoanId(Long loanId);

	// scalar read: tells which user row to lock before the fine itself is loaded
	@Query("select f.userId from Fine f where f.id = :id")
	Optional<Long> findUserIdById(@Param("id") Long id);

	long countByStatus(FineStatus status);

	// what was still owed on the fines in this status (for WAIVED: the amount forgiven)
	@Query("select coalesce(sum(f.amountMinor - f.paidMinor), 0) from Fine f where f.status = :status")
	long sumRemainingByStatus(@Param("status") FineStatus status);

	Page<Fine> findByStatus(FineStatus status, Pageable pageable);

	Page<Fine> findByUserId(Long userId, Pageable pageable);

	Page<Fine> findByUserIdAndStatus(Long userId, FineStatus status, Pageable pageable);

	// [userId, still owed] for the readers among these ids who owe something (admin user list)
	@Query("""
			select f.userId, sum(f.amountMinor - f.paidMinor) from Fine f
			where f.userId in :userIds and f.status = com.library.enums.FineStatus.UNPAID group by f.userId""")
	List<Object[]> sumUnpaidByUser(@Param("userIds") Collection<Long> userIds);

	// what the reader still owes: partly paid fines count only their remainder
	@Query("""
			select coalesce(sum(f.amountMinor - f.paidMinor), 0) from Fine f
			where f.userId = :userId and f.status = com.library.enums.FineStatus.UNPAID""")
	long sumUnpaid(@Param("userId") Long userId);

	// the reader's fines among these ids that still owe something, oldest first (the order payments are applied in)
	@Query("""
			select f from Fine f where f.userId = :userId and f.id in :ids and f.status = com.library.enums.FineStatus.UNPAID
			order by f.createdAt, f.id""")
	List<Fine> findOwedByIds(@Param("userId") Long userId, @Param("ids") Collection<Long> ids);

}
