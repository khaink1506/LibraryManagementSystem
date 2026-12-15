package com.library.repository.membership;

import java.util.List;
import java.util.Optional;

import com.library.entity.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {

	Optional<SubscriptionPlan> findByDefaultPlanTrue();

	List<SubscriptionPlan> findByActiveTrueOrderByPriceMinorAsc();

	List<SubscriptionPlan> findAllByOrderByPriceMinorAsc();

}
