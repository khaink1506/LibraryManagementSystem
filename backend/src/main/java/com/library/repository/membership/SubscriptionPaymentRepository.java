package com.library.repository.membership;

import java.util.List;

import com.library.entity.SubscriptionPayment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionPaymentRepository extends JpaRepository<SubscriptionPayment, Long> {

	boolean existsByCode(String code);

	boolean existsByPlanId(Long planId);

	List<SubscriptionPayment> findTop50ByUserIdOrderByCreatedAtDesc(Long userId);

}
