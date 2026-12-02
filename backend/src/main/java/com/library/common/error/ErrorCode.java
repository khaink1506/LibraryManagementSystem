package com.library.common.error;

import org.springframework.http.HttpStatus;

/**
 * Machine-readable error codes returned in the "code" field of every error response.
 * Modules add their own business codes here (e.g. NO_COPIES_AVAILABLE).
 */
public enum ErrorCode {

	VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ"),
	UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"),
	INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"),
	INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"),
	ACCESS_DENIED(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này"),
	RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy dữ liệu"),
	EMAIL_ALREADY_REGISTERED(HttpStatus.CONFLICT, "Email đã được đăng ký"),
	GENRE_PARENT_NOT_FOUND(HttpStatus.BAD_REQUEST, "Thể loại cha không tồn tại"),
	GENRE_CYCLE(HttpStatus.BAD_REQUEST, "Không thể đặt thể loại vào chính nó hoặc thể loại con của nó"),
	GENRE_NAME_TAKEN(HttpStatus.CONFLICT, "Tên thể loại đã tồn tại trong cùng thể loại cha"),
	GENRE_HAS_CHILDREN(HttpStatus.CONFLICT, "Không thể xóa thể loại đang có thể loại con"),
	GENRE_IN_USE(HttpStatus.CONFLICT, "Thể loại đang được sử dụng"),
	GENRE_NOT_FOUND(HttpStatus.BAD_REQUEST, "Thể loại không tồn tại"),
	INVALID_ISBN(HttpStatus.BAD_REQUEST, "ISBN không hợp lệ"),
	INVALID_QUERY(HttpStatus.BAD_REQUEST, "Tham số truy vấn không hợp lệ"),
	BOOK_ISBN_TAKEN(HttpStatus.CONFLICT, "ISBN đã tồn tại"),
	INVENTORY_BELOW_IN_USE(HttpStatus.CONFLICT, "Tổng số bản không được nhỏ hơn số bản đang được mượn hoặc giữ"),
	BOOK_IN_USE(HttpStatus.CONFLICT, "Sách đang có bản được mượn hoặc giữ, chưa thể ẩn"),
	PLAN_NOT_AVAILABLE(HttpStatus.BAD_REQUEST, "Gói thành viên không tồn tại hoặc đã ngừng cung cấp"),
	PLAN_CODE_TAKEN(HttpStatus.CONFLICT, "Mã gói đã tồn tại"),
	PLAN_CODE_REQUIRED(HttpStatus.BAD_REQUEST, "Mã gói không được để trống"),
	PLAN_IN_USE(HttpStatus.CONFLICT, "Gói đã có người đăng ký hoặc thanh toán nên không thể xóa; hãy tắt gói thay vì xóa"),
	PLAN_DURATION_REQUIRED(HttpStatus.BAD_REQUEST, "Gói không phải gói mặc định phải có thời hạn"),
	WRONG_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng"),
	NO_PASSWORD_SET(HttpStatus.CONFLICT, "Tài khoản đăng nhập bằng Google, không có mật khẩu để đổi"),
	IMAGE_INVALID(HttpStatus.BAD_REQUEST, "Ảnh phải là JPG, PNG hoặc WebP, tối đa 2 MB"),
	ALREADY_ON_DEFAULT_PLAN(HttpStatus.CONFLICT, "Bạn đang dùng gói miễn phí, không có gói nào để hủy"),
	DEFAULT_PLAN_NOT_FOR_SALE(HttpStatus.BAD_REQUEST, "Gói miễn phí không cần mua"),
	DEFAULT_PLAN_LOCKED(HttpStatus.BAD_REQUEST, "Gói mặc định phải luôn hoạt động và không có thời hạn"),
	CANNOT_CHANGE_OWN_ROLE(HttpStatus.BAD_REQUEST, "Bạn không thể tự đổi vai trò của chính mình"),
	CANNOT_BLOCK_SELF(HttpStatus.BAD_REQUEST, "Bạn không thể tự khóa tài khoản của chính mình"),
	BOOK_NOT_AVAILABLE(HttpStatus.CONFLICT, "Sách không còn trong danh mục"),
	ALREADY_RESERVED(HttpStatus.CONFLICT, "Bạn đã đặt cuốn sách này rồi"),
	RESERVATION_LIMIT_REACHED(HttpStatus.CONFLICT, "Bạn đã đạt số sách đặt trước tối đa của gói thành viên"),
	RESERVATION_NOT_OPEN(HttpStatus.CONFLICT, "Phiếu đặt này đã kết thúc"),
	RESERVATION_NOT_WAITING(HttpStatus.CONFLICT, "Chỉ đổi thứ tự được lượt đặt đang chờ"),
	RESERVATION_AT_QUEUE_EDGE(HttpStatus.CONFLICT, "Lượt đặt này đã ở đầu hoặc cuối hàng chờ"),
	HOLD_REMINDER_NOT_READY(HttpStatus.CONFLICT, "Chỉ nhắc được lượt đặt đang giữ sách chờ nhận"),
	HOLD_REMINDED_RECENTLY(HttpStatus.CONFLICT, "Lượt đặt này vừa được nhắc, hãy đợi 24 giờ trước khi nhắc lại"),
	CONCURRENT_UPDATE(HttpStatus.CONFLICT, "Dữ liệu vừa được thay đổi, vui lòng tải lại và thử lại"),
	ACCOUNT_DISABLED(HttpStatus.CONFLICT, "Tài khoản này đang bị khóa"),
	NO_COPIES_AVAILABLE(HttpStatus.CONFLICT, "Không còn bản sách nào trên kệ"),
	LOAN_LIMIT_REACHED(HttpStatus.CONFLICT, "Đã mượn tối đa số sách cho phép của gói thành viên"),
	HAS_OVERDUE_LOANS(HttpStatus.CONFLICT, "Đang có sách quá hạn, cần trả trước khi mượn hoặc đặt sách mới"),
	ALREADY_BORROWING(HttpStatus.CONFLICT, "Đang mượn cuốn sách này"),
	LOAN_ALREADY_RETURNED(HttpStatus.CONFLICT, "Sách này đã được trả"),
	REMINDER_NOT_OVERDUE(HttpStatus.CONFLICT, "Chỉ nhắc được lượt mượn đang quá hạn"),
	REMINDED_RECENTLY(HttpStatus.CONFLICT, "Lượt mượn này vừa được nhắc, hãy đợi 24 giờ trước khi nhắc lại"),
	RENEWAL_LIMIT_REACHED(HttpStatus.CONFLICT, "Đã gia hạn tối đa số lần cho phép"),
	RENEWAL_OVERDUE(HttpStatus.CONFLICT, "Sách đã quá hạn, không thể gia hạn"),
	FINES_BLOCK_BORROWING(HttpStatus.CONFLICT, "Tiền phạt chưa xử lý vượt mức cho phép, cần liên hệ thư viện trước khi mượn hoặc đặt sách"),
	FINE_ALREADY_WAIVED(HttpStatus.CONFLICT, "Khoản phạt này đã được miễn"),
	FINE_ALREADY_PAID(HttpStatus.CONFLICT, "Khoản phạt này đã được trả đủ"),
	NOTHING_TO_PAY(HttpStatus.CONFLICT, "Các khoản phạt đã chọn không còn gì phải trả"),
	PAYMENT_AMOUNT_INVALID(HttpStatus.BAD_REQUEST, "Số tiền thanh toán không hợp lệ"),
	REVIEW_NOT_ALLOWED(HttpStatus.FORBIDDEN, "Bạn chỉ có thể đánh giá sách đã mượn và trả"),
	ALREADY_REVIEWED(HttpStatus.CONFLICT, "Bạn đã đánh giá cuốn sách này rồi, hãy sửa đánh giá cũ"),
	CANNOT_VOTE_OWN_REVIEW(HttpStatus.FORBIDDEN, "Bạn không thể bình chọn cho đánh giá của chính mình"),
	CANNOT_REPORT_OWN_REVIEW(HttpStatus.FORBIDDEN, "Bạn không thể báo cáo đánh giá của chính mình"),
	RENEWAL_BLOCKED_BY_QUEUE(HttpStatus.CONFLICT, "Có bạn đọc khác đang chờ cuốn sách này, không thể gia hạn"),
	INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Đã xảy ra lỗi không mong muốn");

	private final HttpStatus status;
	private final String message;

	ErrorCode(HttpStatus status, String message) {
		this.status = status;
		this.message = message;
	}

	public HttpStatus getStatus() {
		return status;
	}

	public String getMessage() {
		return message;
	}

}
