package com.library.user;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.library.auth.RefreshTokenService;
import com.library.common.LibraryTime;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.fine.FineRepository;
import com.library.loan.LoanRepository;
import com.library.membership.Subscription;
import com.library.membership.SubscriptionPlan;
import com.library.membership.SubscriptionPlanRepository;
import com.library.membership.SubscriptionRepository;
import com.library.membership.SubscriptionStatus;
import com.library.reservation.Reservation;
import com.library.reservation.ReservationRepository;
import com.library.reservation.ReservationService;
import com.library.reservation.ReservationStatus;
import com.library.user.dto.AdminUserRow;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The admin user list (with plan, loans and fines per user) and blocking. Kept out of UserService so the profile
 * code does not depend on the loan, fine, membership and reservation modules.
 */
@Service
public class AdminUserService {

	public enum Status {
		ACTIVE, BLOCKED
	}

	private final UserRepository users;
	private final LoanRepository loans;
	private final FineRepository fines;
	private final SubscriptionRepository subscriptions;
	private final SubscriptionPlanRepository plans;
	private final ReservationRepository reservations;
	private final ReservationService reservationService;
	private final RefreshTokenService refreshTokens;
	private final LibraryTime time;

	public AdminUserService(UserRepository users, LoanRepository loans, FineRepository fines, SubscriptionRepository subscriptions,
			SubscriptionPlanRepository plans, ReservationRepository reservations, ReservationService reservationService,
			RefreshTokenService refreshTokens, LibraryTime time) {
		this.users = users;
		this.loans = loans;
		this.fines = fines;
		this.subscriptions = subscriptions;
		this.plans = plans;
		this.reservations = reservations;
		this.reservationService = reservationService;
		this.refreshTokens = refreshTokens;
		this.time = time;
	}

	/** @param q part of the name or email; role / status: null = any */
	@Transactional(readOnly = true)
	public PageResponse<AdminUserRow> search(String q, Role role, Status status, Pageable pageable) {
		Specification<User> spec = (root, query, cb) -> {
			List<Predicate> where = new ArrayList<>();
			if (q != null && !q.isBlank()) {
				String pattern = "%" + q.strip().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
				where.add(cb.or(cb.like(cb.lower(root.get("email")), pattern, '\\'), cb.like(cb.lower(root.get("fullName")), pattern, '\\')));
			}
			if (role != null) {
				where.add(cb.equal(root.get("role"), role));
			}
			if (status != null) {
				where.add(cb.equal(root.get("enabled"), status == Status.ACTIVE));
			}
			return cb.and(where.toArray(Predicate[]::new));
		};
		Page<User> page = users.findAll(spec, pageable);
		Map<Long, AdminUserRow> rows = rows(page.getContent());
		return PageResponse.from(page.map(user -> rows.get(user.getId())));
	}

	/**
	 * Blocking also signs the user out everywhere (their refresh tokens are revoked; an access token already issued
	 * lives at most one token lifetime) and cancels their open reservations, so a copy held for them goes to the next
	 * reader. Books they have out stay out and are returned as usual. Unblocking restores nothing.
	 */
	@Transactional
	public AdminUserRow setEnabled(Long userId, boolean enabled, Long actingUserId) {
		if (!enabled && userId.equals(actingUserId)) {
			throw new BusinessException(ErrorCode.CANNOT_BLOCK_SELF);
		}
		// user row first, then book rows inside cancelAtDesk: the same lock order as everywhere else
		User user = users.findByIdForUpdate(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		user.setEnabled(enabled);
		// written now: the stock updates in cancelAtDesk clear the persistence context
		users.flush();
		if (!enabled) {
			refreshTokens.revokeAll(userId);
			for (Reservation open : reservations.findByUserIdAndStatusInOrderByQueuedAtAsc(userId, ReservationStatus.OPEN)) {
				reservationService.cancelAtDesk(open.getId());
			}
		}
		return rows(List.of(users.findById(userId).orElseThrow())).get(userId);
	}

	// four queries for a whole page: subscriptions, plans, loan counts, fine sums
	private Map<Long, AdminUserRow> rows(List<User> list) {
		Set<Long> ids = list.stream().map(User::getId).collect(Collectors.toSet());
		Instant now = time.now();
		Map<Long, Long> planOf = subscriptions.findByUserIdInAndStatus(ids, SubscriptionStatus.ACTIVE)
			.stream()
			.filter(s -> !s.isExpiredAt(now)) // expiry is lazy: a lapsed paid plan already means the default plan
			.collect(Collectors.toMap(Subscription::getUserId, Subscription::getPlanId));
		Map<Long, SubscriptionPlan> planById = plans.findAll().stream().collect(Collectors.toMap(SubscriptionPlan::getId, Function.identity()));
		SubscriptionPlan defaultPlan = planById.values().stream().filter(SubscriptionPlan::isDefaultPlan).findFirst().orElseThrow();
		Map<Long, Long> activeLoans = ids.isEmpty() ? Map.of() : pairs(loans.countActiveByUser(ids));
		Map<Long, Long> owed = ids.isEmpty() ? Map.of() : pairs(fines.sumUnpaidByUser(ids));
		return list.stream().collect(Collectors.toMap(User::getId, user -> {
			SubscriptionPlan plan = planById.getOrDefault(planOf.get(user.getId()), defaultPlan);
			return new AdminUserRow(UserMapper.toResponse(user), user.isEnabled(), user.getGoogleSub() != null, plan.getName(),
					plan.isDefaultPlan(), activeLoans.getOrDefault(user.getId(), 0L), owed.getOrDefault(user.getId(), 0L));
		}));
	}

	private static Map<Long, Long> pairs(List<Object[]> rows) {
		return rows.stream().collect(Collectors.toMap(row -> ((Number) row[0]).longValue(), row -> ((Number) row[1]).longValue()));
	}

}
