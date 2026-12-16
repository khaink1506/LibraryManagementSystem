package com.library.repository.fine;

import java.time.Instant;
import java.util.List;

import com.library.entity.FinePayment;
import com.library.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FinePaymentRepository extends JpaRepository<FinePayment, Long> {

	boolean existsByCode(String code);

	@Query("""
			select coalesce(sum(p.amountMinor), 0) from FinePayment p
			where p.userId = :userId and p.status = com.library.enums.PaymentStatus.SUCCEEDED and p.createdAt >= :since""")
	long sumSucceededSince(@Param("userId") Long userId, @Param("since") Instant since);

	// every reader
	@Query("""
			select coalesce(sum(p.amountMinor), 0) from FinePayment p
			where p.status = com.library.enums.PaymentStatus.SUCCEEDED and p.createdAt >= :since""")
	long sumAllSucceededSince(@Param("since") Instant since);

	// successful payments that put money on this fine, oldest first
	@Query("""
			select distinct p from FinePayment p join p.items i
			where i.fineId = :fineId and p.status = com.library.enums.PaymentStatus.SUCCEEDED order by p.createdAt""")
	List<FinePayment> findSucceededForFine(@Param("fineId") Long fineId);

}
