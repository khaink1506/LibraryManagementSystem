package com.library.service.fine;

import com.library.dto.request.fine.PayFinesRequest;
import com.library.dto.request.payment.RecordPaymentRequest;
import com.library.dto.response.payment.FinePaymentResponse;
import com.library.dto.response.common.PageResponse;
import org.springframework.data.domain.Pageable;

public interface FinePaymentService {

	FinePaymentResponse pay(Long userId, PayFinesRequest request);

	void recordAtDesk(Long fineId, RecordPaymentRequest request, Long adminId);

	PageResponse<FinePaymentResponse> history(Long userId, Pageable pageable);

	FinePaymentResponse receipt(Long userId, String code);

}
