package com.library.controller.payment;

import java.time.LocalDate;

import com.library.dto.request.payment.PaymentFilter;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.payment.PaymentDetail;
import com.library.dto.response.payment.PaymentRow;
import com.library.enums.PaymentKind;
import com.library.enums.PaymentSource;
import com.library.enums.PaymentStatus;
import com.library.service.payment.AdminPaymentService;
import com.library.util.Csv;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Every payment (fines and plans, online and at the desk) for the admin. ADMIN only (SecurityConfig /api/admin/**).
 * Filters: type FINE|PLAN, status SUCCEEDED|FAILED, source ONLINE|DESK, from/to (library days, inclusive), q (code,
 * reader name or email).
 */
@RestController
@RequestMapping("/api/admin/payments")
public class AdminPaymentController {

	private final AdminPaymentService paymentService;

	public AdminPaymentController(AdminPaymentService paymentService) {
		this.paymentService = paymentService;
	}

	@GetMapping
	ApiResponse<PageResponse<PaymentRow>> list(@RequestParam(required = false) PaymentKind type, @RequestParam(required = false) PaymentStatus status,
			@RequestParam(required = false) PaymentSource source, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to, @RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return ApiResponse.ok(paymentService.list(new PaymentFilter(type, status, source, from, to, q), page, size));
	}

	// the rows the list would show (all pages), as thanh-toan.csv
	@GetMapping(value = "/export.csv", produces = "text/csv")
	ResponseEntity<byte[]> export(@RequestParam(required = false) PaymentKind type, @RequestParam(required = false) PaymentStatus status,
			@RequestParam(required = false) PaymentSource source, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to, @RequestParam(required = false) String q) {
		return Csv.download("thanh-toan.csv", paymentService.exportCsv(new PaymentFilter(type, status, source, from, to, q)));
	}

	@GetMapping("/{code}")
	ApiResponse<PaymentDetail> detail(@PathVariable String code) {
		return ApiResponse.ok(paymentService.detail(code));
	}

}
