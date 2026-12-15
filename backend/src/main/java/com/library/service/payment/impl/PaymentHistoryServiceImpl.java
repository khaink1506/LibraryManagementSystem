package com.library.service.payment.impl;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import com.library.dto.response.payment.PaymentRecord;
import com.library.entity.FinePayment;
import com.library.entity.SubscriptionPayment;
import com.library.entity.SubscriptionPlan;
import com.library.enums.BillingCycle;
import com.library.enums.PaymentKind;
import com.library.repository.fine.FinePaymentRepository;
import com.library.repository.membership.SubscriptionPaymentRepository;
import com.library.repository.membership.SubscriptionPlanRepository;
import com.library.service.payment.PaymentHistoryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A reader's fine and plan payments in one list, newest first. */
@Service
public class PaymentHistoryServiceImpl implements PaymentHistoryService {

	static final int LIMIT = 50;

	private final FinePaymentRepository finePayments;
	private final SubscriptionPaymentRepository planPayments;
	private final SubscriptionPlanRepository plans;

	public PaymentHistoryServiceImpl(FinePaymentRepository finePayments, SubscriptionPaymentRepository planPayments,
			SubscriptionPlanRepository plans) {
		this.finePayments = finePayments;
		this.planPayments = planPayments;
		this.plans = plans;
	}

	// shortcut: the latest 50 of each kind merged, no paging; add a UNION query with paging if readers pay a lot
	@Transactional(readOnly = true)
	@Override
	public List<PaymentRecord> historyOf(Long userId) {
		List<SubscriptionPayment> planList = planPayments.findTop50ByUserIdOrderByCreatedAtDesc(userId);
		Map<Long, String> planNames = plans.findAllById(planList.stream().map(SubscriptionPayment::getPlanId).toList())
			.stream()
			.collect(Collectors.toMap(SubscriptionPlan::getId, SubscriptionPlan::getName));

		Stream<PaymentRecord> fines = finePayments.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream()
			.map(p -> new PaymentRecord(p.getCode(), PaymentKind.FINE, fineDescription(p), p.getMethod(), p.getCardLast4(),
					p.getAmountMinor(), p.getStatus().name(), p.getCreatedAt()));
		Stream<PaymentRecord> planRecords = planList.stream()
			.map(p -> new PaymentRecord(p.getCode(), PaymentKind.PLAN,
					"Gói " + planNames.get(p.getPlanId()) + (p.getBilling() == BillingCycle.YEAR ? " · 1 năm" : ""),
					p.getMethod(), p.getCardLast4(), p.getAmountMinor(), p.getStatus().name(), p.getCreatedAt()));
		return Stream.concat(fines, planRecords).sorted(Comparator.comparing(PaymentRecord::getCreatedAt).reversed()).limit(LIMIT).toList();
	}

	private static String fineDescription(FinePayment payment) {
		int count = payment.getItems().size();
		return count > 1 ? "Tiền phạt · " + count + " khoản" : "Tiền phạt";
	}

}
