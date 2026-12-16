package com.library.service.fine;

import com.library.dto.request.payment.RecordPaymentRequest;

public interface FinePaymentService {

	void recordAtDesk(Long fineId, RecordPaymentRequest request, Long adminId);

}
