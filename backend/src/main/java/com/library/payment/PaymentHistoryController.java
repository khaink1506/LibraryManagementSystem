package com.library.payment;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import com.library.fine.FinePayment;
import com.library.fine.FinePaymentRepository;
import com.library.membership.SubscriptionPayment;
import com.library.membership.SubscriptionPaymentRepository;
import com.library.membership.SubscriptionPlan;
import com.library.membership.SubscriptionPlanRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

// every payment of the signed-in reader (fines and plans) for the profile page
@RestController
public class PaymentHistoryController {

	static final int LIMIT = 50;

	public enum Kind {
		FINE, PLAN
	}

	/** status: SUCCEEDED | FAILED, the same values in both payment tables. */
	public record PaymentRecord(String code, Kind kind, String description, PaymentMethod method, String cardLast4,
			long amountMinor, String status, Instant createdAt) {
	}

	private final FinePaymentRepository finePayments;
	private final SubscriptionPaymentRepository planPayments;
	private final SubscriptionPlanRepository plans;

	public PaymentHistoryController(FinePaymentRepository finePayments, SubscriptionPaymentRepository planPayments,
			SubscriptionPlanRepository plans) {
		this.finePayments = finePayments;
		this.planPayments = planPayments;
		this.plans = plans;
	}

	// shortcut: the latest 50 of each kind merged, no paging; add a UNION query with paging if readers pay a lot
	@GetMapping("/api/me/payments")
	@Transactional(readOnly = true)
	List<PaymentRecord> history(@AuthenticationPrincipal Jwt jwt) {
		return historyOf(Long.valueOf(jwt.getSubject()));
	}

	// the same list for any reader, for the admin's user drawer (ADMIN only: SecurityConfig /api/admin/**)
	@GetMapping("/api/admin/users/{userId}/payments")
	@Transactional(readOnly = true)
	List<PaymentRecord> historyForAdmin(@PathVariable Long userId) {
		return historyOf(userId);
	}

	private List<PaymentRecord> historyOf(Long userId) {
		List<SubscriptionPayment> planList = planPayments.findTop50ByUserIdOrderByCreatedAtDesc(userId);
		Map<Long, String> planNames = plans.findAllById(planList.stream().map(SubscriptionPayment::getPlanId).toList())
			.stream()
			.collect(Collectors.toMap(SubscriptionPlan::getId, SubscriptionPlan::getName));

		Stream<PaymentRecord> fines = finePayments.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream()
			.map(p -> new PaymentRecord(p.getCode(), Kind.FINE, fineDescription(p), p.getMethod(), p.getCardLast4(),
					p.getAmountMinor(), p.getStatus().name(), p.getCreatedAt()));
		Stream<PaymentRecord> planRecords = planList.stream()
			.map(p -> new PaymentRecord(p.getCode(), Kind.PLAN,
					"Gói " + planNames.get(p.getPlanId()) + (p.getBilling() == SubscriptionPayment.Billing.YEAR ? " · 1 năm" : ""),
					p.getMethod(), p.getCardLast4(), p.getAmountMinor(), p.getStatus().name(), p.getCreatedAt()));
		return Stream.concat(fines, planRecords).sorted(Comparator.comparing(PaymentRecord::createdAt).reversed()).limit(LIMIT).toList();
	}

	private static String fineDescription(FinePayment payment) {
		int count = payment.getItems().size();
		return count > 1 ? "Tiền phạt · " + count + " khoản" : "Tiền phạt";
	}

}
