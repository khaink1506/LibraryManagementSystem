package com.library.membership;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {

	Optional<SubscriptionPlan> findByDefaultPlanTrue();

	List<SubscriptionPlan> findByActiveTrueOrderByPriceMinorAsc();

	List<SubscriptionPlan> findAllByOrderByPriceMinorAsc();

}
