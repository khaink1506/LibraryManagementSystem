package com.library.repository.membership;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.library.entity.Subscription;
import com.library.enums.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long>, JpaSpecificationExecutor<Subscription> {

	Optional<Subscription> findByUserIdAndStatus(Long userId, SubscriptionStatus status);

	boolean existsByPlanId(Long planId);

	List<Subscription> findByUserIdInAndStatus(Collection<Long> userIds, SubscriptionStatus status);

}
