package com.library.payment;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import com.library.common.Csv;
import com.library.common.PageResponse;
import com.library.payment.PaymentHistoryController.Kind;
import com.library.payment.dto.PaymentDetail;
import com.library.payment.dto.PaymentRow;
import org.springframework.beans.factory.annotation.Value;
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

	private static final Map<PaymentMethod, String> METHOD_LABELS = Map.of(PaymentMethod.CARD, "Thẻ ngân hàng", PaymentMethod.EWALLET,
			"Ví điện tử", PaymentMethod.BANK, "Chuyển khoản ngân hàng", PaymentMethod.CASH, "Tiền mặt tại quầy", PaymentMethod.TRANSFER,
			"Chuyển khoản (thư viện xác nhận)");

	private final AdminPaymentService paymentService;
	private final ZoneId zone;

	public AdminPaymentController(AdminPaymentService paymentService, @Value("${app.zone:Asia/Ho_Chi_Minh}") ZoneId zone) {
		this.paymentService = paymentService;
		this.zone = zone;
	}

	@GetMapping
	PageResponse<PaymentRow> list(@RequestParam(required = false) Kind type, @RequestParam(required = false) AdminPaymentService.Status status,
			@RequestParam(required = false) AdminPaymentService.Source source, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to, @RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return paymentService.list(new AdminPaymentService.Filter(type, status, source, from, to, q), Math.max(0, page),
				Math.min(Math.max(size, 1), 100)); // Math.clamp is Java 21+, the project is on 17
	}

	// the rows the list would show (all pages), as thanh-toan.csv
	@GetMapping(value = "/export.csv", produces = "text/csv")
	ResponseEntity<byte[]> export(@RequestParam(required = false) Kind type, @RequestParam(required = false) AdminPaymentService.Status status,
			@RequestParam(required = false) AdminPaymentService.Source source, @RequestParam(required = false) LocalDate from,
			@RequestParam(required = false) LocalDate to, @RequestParam(required = false) String q) {
		List<PaymentRow> rows = paymentService.export(new AdminPaymentService.Filter(type, status, source, from, to, q));
		DateTimeFormatter when = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(zone);
		return Csv.download("thanh-toan.csv",
				List.of("Mã giao dịch", "Loại", "Bạn đọc", "Email", "Nội dung", "Số tiền (đ)", "Phương thức", "Trạng thái", "Nguồn", "Thời điểm"),
				rows.stream().map(r -> List.of(r.code(), r.kind() == Kind.FINE ? "Phạt" : "Gói", r.memberName(), r.memberEmail(), r.description(),
						String.valueOf(r.amountMinor()), METHOD_LABELS.get(r.method()) + (r.cardLast4() == null ? "" : " •••• " + r.cardLast4()),
						"SUCCEEDED".equals(r.status()) ? "Thành công" : "Thất bại", r.desk() ? "Tại quầy" : "Online", when.format(r.createdAt()))));
	}

	@GetMapping("/{code}")
	PaymentDetail detail(@PathVariable String code) {
		return paymentService.detail(code);
	}

}
