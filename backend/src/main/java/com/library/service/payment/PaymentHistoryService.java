package com.library.service.payment;

import java.util.List;

import com.library.dto.response.payment.PaymentRecord;

public interface PaymentHistoryService {

	List<PaymentRecord> historyOf(Long userId);

}
