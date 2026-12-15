package com.library.service.payment;

import com.library.dto.request.payment.PaymentFilter;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.payment.PaymentDetail;
import com.library.dto.response.payment.PaymentRow;

public interface AdminPaymentService {

	PageResponse<PaymentRow> list(PaymentFilter filter, int page, int size);

	byte[] exportCsv(PaymentFilter filter);

	PaymentDetail detail(String code);

}
