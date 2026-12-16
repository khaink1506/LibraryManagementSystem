package com.library.exception;

import org.springframework.http.HttpStatus;

/**
 * Machine-readable error codes returned in the "code" field of every error response.
 * Modules add their own business codes here (e.g. NO_COPIES_AVAILABLE).
 */
public enum ErrorCode {

	VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ"),
	UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"),
	INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"),
	INVALID_RESET_TOKEN(HttpStatus.BAD_REQUEST, "Link đặt lại mật khẩu không hợp lệ, đã được dùng hoặc đã hết hạn"),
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
	AUTHOR_NAME_TAKEN(HttpStatus.CONFLICT, "Tên tác giả đã tồn tại"),
	AUTHOR_IN_USE(HttpStatus.CONFLICT, "Tác giả đang có sách, chưa thể xóa"),
	INVENTORY_BELOW_IN_USE(HttpStatus.CONFLICT, "Tổng số bản không được nhỏ hơn số bản đang được mượn"),
	BOOK_IN_USE(HttpStatus.CONFLICT, "Sách đang có bản được mượn, chưa thể ẩn"),
	WRONG_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng"),
	IMAGE_INVALID(HttpStatus.BAD_REQUEST, "Ảnh phải là JPG, PNG hoặc WebP, tối đa 2 MB"),
	CANNOT_CHANGE_OWN_ROLE(HttpStatus.BAD_REQUEST, "Bạn không thể tự đổi vai trò của chính mình"),
	CANNOT_BLOCK_SELF(HttpStatus.BAD_REQUEST, "Bạn không thể tự khóa tài khoản của chính mình"),
	BOOK_NOT_AVAILABLE(HttpStatus.CONFLICT, "Sách không còn trong danh mục"),
	CONCURRENT_UPDATE(HttpStatus.CONFLICT, "Dữ liệu vừa được thay đổi, vui lòng tải lại và thử lại"),
	ACCOUNT_DISABLED(HttpStatus.CONFLICT, "Tài khoản này đang bị khóa"),
	NO_COPIES_AVAILABLE(HttpStatus.CONFLICT, "Không còn bản sách nào trên kệ"),
	LOAN_LIMIT_REACHED(HttpStatus.CONFLICT, "Đã mượn tối đa số sách cho phép"),
	HAS_OVERDUE_LOANS(HttpStatus.CONFLICT, "Đang có sách quá hạn, cần trả trước khi mượn sách mới"),
	ALREADY_BORROWING(HttpStatus.CONFLICT, "Đang mượn cuốn sách này"),
	LOAN_ALREADY_RETURNED(HttpStatus.CONFLICT, "Sách này đã được trả"),
	RENEWAL_LIMIT_REACHED(HttpStatus.CONFLICT, "Đã gia hạn tối đa số lần cho phép"),
	RENEWAL_OVERDUE(HttpStatus.CONFLICT, "Sách đã quá hạn, không thể gia hạn"),
	FINES_BLOCK_BORROWING(HttpStatus.CONFLICT, "Tiền phạt chưa xử lý vượt mức cho phép, cần liên hệ thư viện trước khi mượn sách"),
	FINE_ALREADY_WAIVED(HttpStatus.CONFLICT, "Khoản phạt này đã được miễn"),
	FINE_ALREADY_PAID(HttpStatus.CONFLICT, "Khoản phạt này đã được trả đủ"),
	PAYMENT_AMOUNT_INVALID(HttpStatus.BAD_REQUEST, "Số tiền thanh toán không hợp lệ"),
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
