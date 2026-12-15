package com.library.repository.fine;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.library.entity.FinePayment;
import com.library.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FinePaymentRepository extends JpaRepository<FinePayment, Long> {

	Page<FinePayment> findByUserId(Long userId, Pageable pageable);

	Optional<FinePayment> findByCodeAndUserId(String code, Long userId);

	boolean existsByCode(String code);

	List<FinePayment> findTop50ByUserIdOrderByCreatedAtDesc(Long userId);

	@Query("""
			select coalesce(sum(p.amountMinor), 0) from FinePayment p
			where p.userId = :userId and p.status = com.library.enums.PaymentStatus.SUCCEEDED and p.createdAt >= :since""")
	long sumSucceededSince(@Param("userId") Long userId, @Param("since") Instant since);

	// every reader, online and desk payments alike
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
