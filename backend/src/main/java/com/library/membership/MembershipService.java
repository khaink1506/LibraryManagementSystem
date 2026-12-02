package com.library.membership;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.common.LibraryTime;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.membership.dto.PlanRequest;
import com.library.membership.dto.PlanResponse;
import com.library.membership.dto.SubscriptionResponse;
import com.library.membership.dto.SubscriptionRow;
import com.library.user.User;
import com.library.user.UserMapper;
import com.library.user.UserRepository;
import com.library.user.dto.UserResponse;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MembershipService {

	private final SubscriptionPlanRepository plans;
	private final SubscriptionRepository subscriptions;
	private final UserRepository users;
	private final LibraryTime time;
	private final SubscriptionPaymentRepository payments;

	public MembershipService(SubscriptionPlanRepository plans, SubscriptionRepository subscriptions, UserRepository users,
			LibraryTime time, SubscriptionPaymentRepository payments) {
		this.payments = payments;
		this.plans = plans;
		this.subscriptions = subscriptions;
		this.users = users;
		this.time = time;
	}

	@Transactional(readOnly = true)
	public List<PlanResponse> plans(boolean includeInactive) {
		return (includeInactive ? plans.findAllByOrderByPriceMinorAsc() : plans.findByActiveTrueOrderByPriceMinorAsc())
			.stream()
			.map(MembershipMapper::toResponse)
			.toList();
	}

	@Transactional
	public PlanResponse createPlan(PlanRequest request) {
		if (request.code() == null) {
			throw new BusinessException(ErrorCode.PLAN_CODE_REQUIRED);
		}
		SubscriptionPlan plan = new SubscriptionPlan(request.code());
		apply(plan, request);
		try {
			return MembershipMapper.toResponse(plans.saveAndFlush(plan));
		}
		catch (DataIntegrityViolationException ex) {
			throw new BusinessException(ErrorCode.PLAN_CODE_TAKEN);
		}
	}

	@Transactional
	public PlanResponse updatePlan(Long id, PlanRequest request) {
		SubscriptionPlan plan = plans.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		apply(plan, request);
		return MembershipMapper.toResponse(plan);
	}

	/**
	 * Every reader's subscriptions for the admin. Expiry is lazy (a row stays ACTIVE until the reader next uses the
	 * library), so ACTIVE/EXPIRED here are judged by the end date, the same way {@link #currentPlan} does.
	 */
	@Transactional(readOnly = true)
	public PageResponse<SubscriptionRow> subscriptions(SubscriptionStatus status, Long planId, String q, Pageable pageable) {
		Instant now = time.now();
		Specification<Subscription> spec = (root, query, cb) -> {
			List<Predicate> where = new ArrayList<>();
			Predicate stillRunning = cb.or(cb.isNull(root.get("endsAt")), cb.greaterThan(root.get("endsAt"), now));
			if (status == SubscriptionStatus.ACTIVE) {
				where.add(cb.and(cb.equal(root.get("status"), SubscriptionStatus.ACTIVE), stillRunning));
			}
			else if (status == SubscriptionStatus.EXPIRED) {
				where.add(cb.or(cb.equal(root.get("status"), SubscriptionStatus.EXPIRED),
						cb.and(cb.equal(root.get("status"), SubscriptionStatus.ACTIVE), cb.not(stillRunning))));
			}
			else if (status != null) {
				where.add(cb.equal(root.get("status"), status));
			}
			if (planId != null) {
				where.add(cb.equal(root.get("planId"), planId));
			}
			if (q != null && !q.isBlank()) {
				String pattern = "%" + q.strip().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
				Subquery<Long> readers = query.subquery(Long.class);
				Root<User> user = readers.from(User.class);
				readers.select(user.get("id")).where(cb.or(cb.like(cb.lower(user.get("fullName")), pattern, '\\'),
						cb.like(cb.lower(user.get("email")), pattern, '\\')));
				where.add(root.get("userId").in(readers));
			}
			return cb.and(where.toArray(Predicate[]::new));
		};
		Page<Subscription> page = subscriptions.findAll(spec, pageable);
		List<Subscription> list = page.getContent();
		Set<Long> userIds = new HashSet<>();
		list.forEach(s -> {
			userIds.add(s.getUserId());
			if (s.getAssignedBy() != null) {
				userIds.add(s.getAssignedBy());
			}
		});
		Map<Long, User> people = users.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, Function.identity()));
		Map<Long, SubscriptionPlan> byPlan = plans.findAllById(list.stream().map(Subscription::getPlanId).collect(Collectors.toSet()))
			.stream()
			.collect(Collectors.toMap(SubscriptionPlan::getId, Function.identity()));
		return PageResponse.from(page.map(s -> {
			UserResponse reader = UserMapper.toResponse(people.get(s.getUserId()));
			SubscriptionPlan plan = byPlan.get(s.getPlanId());
			SubscriptionStatus shown = s.getStatus() == SubscriptionStatus.ACTIVE && s.isExpiredAt(now) ? SubscriptionStatus.EXPIRED : s.getStatus();
			return new SubscriptionRow(s.getId(), s.getUserId(), reader.fullName(), reader.email(), reader.avatarUrl(), plan.getId(),
					plan.getName(), plan.isDefaultPlan(), shown, s.getStartsAt(), s.getEndsAt(),
					s.getAssignedBy() == null ? null : people.get(s.getAssignedBy()).getFullName());
		}));
	}

	/**
	 * Only a plan nobody ever subscribed to or paid for (a mistake) can be deleted; a used plan keeps its history and
	 * is deactivated instead. The default plan can never be deleted.
	 */
	@Transactional
	public void deletePlan(Long id) {
		SubscriptionPlan plan = plans.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		if (plan.isDefaultPlan()) {
			throw new BusinessException(ErrorCode.DEFAULT_PLAN_LOCKED);
		}
		if (subscriptions.existsByPlanId(id) || payments.existsByPlanId(id)) {
			throw new BusinessException(ErrorCode.PLAN_IN_USE);
		}
		plans.delete(plan);
		try {
			plans.flush();
		}
		catch (DataIntegrityViolationException ex) {
			// a subscription created at the same moment: the FK still protects it
			throw new BusinessException(ErrorCode.PLAN_IN_USE);
		}
	}

	/** Every new account starts on the default (FREE) plan; called in the same transaction that creates the user. */
	@Transactional
	public void assignDefaultPlan(Long userId) {
		subscriptions.save(new Subscription(userId, defaultPlan(), time.now(), null));
	}

	/** Limits that apply to the user right now (expired plans already fall back to FREE). */
	@Transactional
	public PlanResponse currentPlan(Long userId) {
		return currentSubscription(userId).plan();
	}

	@Transactional
	public SubscriptionResponse currentSubscription(Long userId) {
		lockUser(userId);
		return toResponse(activeSubscription(userId, time.now()));
	}

	/**
	 * Admin assigns a plan. Same plan again: extend from the current end date. Another plan: it starts now and the
	 * current one is cancelled (no refund, no proration).
	 */
	@Transactional
	public SubscriptionResponse assign(Long userId, Long planId, Long assignedBy) {
		return assign(userId, planId, assignedBy, 1);
	}

	/** Same as {@link #assign(Long, Long, Long)} for {@code periods} plan periods at once (a yearly purchase is 12). */
	@Transactional
	public SubscriptionResponse assign(Long userId, Long planId, Long assignedBy, int periods) {
		lockUser(userId);
		SubscriptionPlan plan = plans.findById(planId)
			.filter(SubscriptionPlan::isActive)
			.orElseThrow(() -> new BusinessException(ErrorCode.PLAN_NOT_AVAILABLE));
		Instant now = time.now();
		Subscription current = activeSubscription(userId, now);
		Integer days = plan.getDurationDays();
		if (current.getPlanId().equals(planId)) {
			if (days != null) {
				current.extend(days * periods);
			}
			return toResponse(current);
		}
		current.cancel();
		// IDENTITY ids make save() INSERT immediately, before pending UPDATEs: flush the cancel first or the
		// UNIQUE(active_user_id) constraint sees two ACTIVE rows
		subscriptions.flush();
		Subscription next = new Subscription(userId, plan, now, assignedBy);
		if (days != null && periods > 1) {
			next.extend(days * (periods - 1));
		}
		return toResponse(subscriptions.save(next));
	}

	/** The reader drops their paid plan: back to the default plan right away, no refund. */
	@Transactional
	public SubscriptionResponse cancelToDefault(Long userId) {
		lockUser(userId);
		Instant now = time.now();
		Subscription current = activeSubscription(userId, now);
		SubscriptionPlan fallback = defaultPlan();
		if (current.getPlanId().equals(fallback.getId())) {
			throw new BusinessException(ErrorCode.ALREADY_ON_DEFAULT_PLAN);
		}
		current.cancel();
		subscriptions.flush(); // same ordering reason as in assign()
		return toResponse(subscriptions.save(new Subscription(userId, fallback, now, null)));
	}

	/**
	 * The user's ACTIVE subscription, expiring it first if its end date has passed (lazy expiry: always correct
	 * when read, without waiting for a scheduled job). Caller must hold the user row lock.
	 */
	private Subscription activeSubscription(Long userId, Instant now) {
		Subscription current = subscriptions.findByUserIdAndStatus(userId, SubscriptionStatus.ACTIVE).orElse(null);
		if (current != null && !current.isExpiredAt(now)) {
			return current;
		}
		if (current != null) {
			current.expire();
			subscriptions.flush(); // same ordering reason as in assign()
		}
		return subscriptions.save(new Subscription(userId, defaultPlan(), now, null));
	}

	// one row lock per user: two concurrent changes for the same user run one after the other
	private void lockUser(Long userId) {
		users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	private SubscriptionPlan defaultPlan() {
		return plans.findByDefaultPlanTrue().orElseThrow(() -> new IllegalStateException("The default plan is missing"));
	}

	private SubscriptionResponse toResponse(Subscription subscription) {
		SubscriptionPlan plan = plans.findById(subscription.getPlanId()).orElseThrow();
		return MembershipMapper.toResponse(subscription, plan);
	}

	private static void apply(SubscriptionPlan plan, PlanRequest request) {
		if (plan.isDefaultPlan() && (request.durationDays() != null || !request.active())) {
			throw new BusinessException(ErrorCode.DEFAULT_PLAN_LOCKED);
		}
		if (!plan.isDefaultPlan() && request.durationDays() == null) {
			throw new BusinessException(ErrorCode.PLAN_DURATION_REQUIRED);
		}
		plan.update(request.name(), request.description(), request.priceMinor(), request.yearlyPriceMinor(), request.durationDays(),
				request.maxActiveLoans(), request.loanPeriodDays(), request.maxRenewals(), request.maxActiveReservations(),
				request.active());
	}

}
