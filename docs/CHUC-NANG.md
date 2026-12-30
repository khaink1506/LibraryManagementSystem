# Hệ thống quản lý thư viện có bao nhiêu chức năng và mỗi chức năng chạy ra sao

## Trả lời ngắn

**Hệ thống có 5 nhóm, 17 chức năng.**

Cách đếm: theo chức năng cấp 2 của sơ đồ phân rã chức năng (BFD) trong `docs/DESIGN.md` mục 2. Đếm theo cách khác sẽ ra số khác: 22 use case (cùng tài liệu) hoặc 58 địa chỉ API trong code. Vài tiện ích ngoài BFD được liệt kê ở phụ lục và không cộng vào con số 17.

| Nhóm | Số chức năng | Nói đơn giản |
|---|---|---|
| 1. Tài khoản và người dùng | 4 (1.1–1.4) | Đăng ký, đăng nhập, hồ sơ, quên mật khẩu, quản lý người dùng |
| 2. Danh mục sách | 4 (2.1–2.4) | Thể loại, tác giả, sách và số bản, tìm sách |
| 3. Mượn trả | 3 (3.1–3.3) | Cho mượn, nhận trả, theo dõi và gia hạn |
| 4. Phạt | 4 (4.1–4.4) | Tính phạt, thu tiền, miễn phạt, đặt quy tắc |
| 5. Email thông báo | 2 (5.1–5.2) | Nhắc hạn trả, gửi email ở nền |

## Ai dùng được gì

Vai trò cao hơn có mọi quyền của vai trò thấp hơn: Quản trị (ADMIN) ⊃ Thủ thư (LIBRARIAN) ⊃ Bạn đọc (MEMBER). "Khách" là người chưa đăng nhập. Ký hiệu "+" nghĩa là vai trò đó và cao hơn.

| Mã | Chức năng | Khách | MEMBER | LIBRARIAN | ADMIN | Hệ thống |
|---|---|---|---|---|---|---|
| 1.1 | Đăng ký, đăng nhập, đăng xuất | Có | Có | Có | Có | |
| 1.2 | Hồ sơ cá nhân | | Có | Có | Có | |
| 1.3 | Quên và đặt lại mật khẩu | Có | Có | Có | Có | |
| 1.4 | Quản lý người dùng | | | | Có | |
| 2.1 | Quản lý thể loại | | | | Có | |
| 2.2 | Quản lý tác giả | | | Chỉ qua API (không có trang) | Qua API và form sách | |
| 2.3 | Quản lý sách và tồn kho | | | | Có | |
| 2.4 | Tra cứu sách | Có | Có | Có | Có | |
| 3.1 | Cho mượn | | | Có | Có | |
| 3.2 | Nhận trả | | | Có | Có | |
| 3.3 | Theo dõi và gia hạn | | Sách của mình | Của mọi người, tại quầy | Như thủ thư | |
| 4.1 | Tính phạt | | Xem phạt của mình | Xem phạt của mình và của bạn đọc tại quầy | Xem tất cả | Tự tính |
| 4.2 | Thu tiền phạt | | | | Có | |
| 4.3 | Miễn phạt | | | | Có | |
| 4.4 | Cấu hình quy tắc phạt | | | | Có | |
| 5.1 | Nhắc hạn trả | | Bật/tắt | Bật/tắt | Bật/tắt | Tự gửi |
| 5.2 | Gửi email qua hàng đợi | | | | | Tự chạy |

Phân quyền được kiểm ở backend (`backend/src/main/java/com/library/config/SecurityConfig.java`):

| Đường dẫn API | Ai được gọi |
|---|---|
| `/api/auth/change-password` | Phải đăng nhập |
| `/api/auth/**` còn lại | Ai cũng được |
| GET `/api/books/**`, `/api/genres/**`, `/api/covers/*`, `/api/avatars/*` | Ai cũng được |
| `/api/admin/authors/**` | LIBRARIAN+ |
| `/api/admin/**` còn lại | ADMIN |
| `/api/desk/**` | LIBRARIAN+ |
| Mọi đường dẫn khác (gồm `/api/me/**`) | Phải đăng nhập (vai trò nào cũng được) |

Trên giao diện, `frontend/src/components/RequireRole.jsx` chỉ ẩn/chặn trang cho gọn; đó không phải lớp bảo mật.

---

## Nhóm 1. Tài khoản và người dùng

Đường dẫn file trong báo cáo: `controller/…`, `service/…`, `util/…`, `config/…` nằm dưới `backend/src/main/java/com/library/`; `features/…`, `components/…` nằm dưới `frontend/src/`.

### 1.1 Đăng ký, đăng nhập, đăng xuất
- **Ai dùng:** Khách (đăng ký, đăng nhập); mọi người đã đăng nhập (đăng xuất).
- **Màn hình:** `/register`, `/login`.
- **API:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`.
- **Luồng:**
  1. Đăng ký bằng họ tên, email, mật khẩu, số điện thoại (không bắt buộc); trang đăng ký tự đăng nhập luôn sau đó.
  2. Đăng nhập đúng thì nhận access token (15 phút) và refresh token (7 ngày) trong cookie HttpOnly, Secure, SameSite=Strict.
  3. Khi access token hết hạn, giao diện gọi `refresh`; mỗi refresh token chỉ dùng một lần.
  4. Đăng xuất thu hồi refresh token và xoá cookie.
- **Quy tắc:** tài khoản tự đăng ký luôn là MEMBER; mật khẩu 8 ký tự trở lên, tối đa 72 byte; email không trùng; sai email, sai mật khẩu hay bị khoá đều trả cùng một lỗi; refresh token đã dùng mà bị gửi lại thì thu hồi mọi phiên; bỏ chọn "ghi nhớ đăng nhập" thì cookie mất khi đóng trình duyệt.
- **File:** `controller/auth/AuthController.java`, `service/auth/impl/AuthServiceImpl.java`, `service/auth/impl/RefreshTokenServiceImpl.java`, `features/auth/`.

### 1.2 Quản lý hồ sơ cá nhân
- **Ai dùng:** mọi người đã đăng nhập.
- **Màn hình:** `/me` (ba tab: Thông tin cá nhân, Bảo mật, Thông báo).
- **API:** `GET /api/me`, `PUT /api/me`, `PUT /api/me/notifications`, `POST /api/me/avatar`, `POST /api/auth/change-password`, `GET /api/me/stats`.
- **Luồng:**
  1. Xem thông tin và số sách đã trả ("Sách đã đọc").
  2. Sửa họ tên, điện thoại, địa chỉ; email không đổi được.
  3. Tải ảnh đại diện.
  4. Đổi mật khẩu (nhập mật khẩu cũ); các thiết bị khác bị đăng xuất, thiết bị này nhận phiên mới.
  5. Bật/tắt email nhắc hạn trả.
- **Quy tắc:** ảnh JPG/PNG/WebP tối đa 2 MB, nhận dạng theo nội dung file và đặt tên ngẫu nhiên.
- **File:** `controller/user/MeController.java`, `service/user/impl/UserServiceImpl.java`, `service/common/impl/ImageStorageImpl.java`, `features/me/pages/ProfilePage.jsx`.

### 1.3 Quên và đặt lại mật khẩu
- **Ai dùng:** Khách.
- **Màn hình:** `/forgot-password`, `/reset-password`.
- **API:** `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`.
- **Luồng:**
  1. Nhập email; hệ thống luôn trả lời giống nhau dù email có tài khoản hay không.
  2. Nếu có, gửi email chứa link đặt lại (qua hàng đợi, xem 5.2).
  3. Mở link, nhập mật khẩu mới.
  4. Mọi phiên đăng nhập của tài khoản bị thu hồi.
- **Quy tắc:** link hết hạn sau 15 phút (`app.password-reset.ttl`), dùng một lần, chỉ link mới nhất có hiệu lực; yêu cầu lại trong vòng 1 phút thì không gửi; tài khoản bị khoá không đặt lại được; địa chỉ trong link lấy từ `APP_FRONTEND_URL`.
- **File:** `controller/auth/AuthController.java`, `service/auth/impl/AuthServiceImpl.java`.

### 1.4 Quản lý người dùng
- **Ai dùng:** ADMIN.
- **Màn hình:** `/admin/users` (kèm ngăn chi tiết từng người).
- **API:** `GET /api/admin/users`, `PATCH /api/admin/users/{id}/role`, `PATCH /api/admin/users/{id}/status`; ngăn chi tiết dùng thêm `GET /api/desk/loans`, `GET /api/admin/fines`.
- **Luồng:**
  1. Tìm theo tên/email, lọc theo vai trò và trạng thái; mỗi dòng có số sách đang mượn và nợ phạt.
  2. Mở chi tiết để xem lượt mượn và phạt.
  3. Đổi vai trò, hoặc khoá/mở khoá tài khoản.
- **Quy tắc:** không tự đổi vai trò và không tự khoá mình; khoá thì thu hồi mọi refresh token nhưng access token đã cấp còn dùng được tối đa 15 phút; vai trò mới cũng có hiệu lực ở lần làm mới token; người bị khoá vẫn phải trả sách đang mượn.
- **File:** `controller/user/AdminUserController.java`, `service/user/impl/AdminUserServiceImpl.java`, `service/user/impl/UserServiceImpl.java`, `features/admin/pages/AdminUsersPage.jsx`.

## Nhóm 2. Danh mục sách

### 2.1 Quản lý thể loại
- **Ai dùng:** ADMIN quản lý; ai cũng xem được cây thể loại đang bật.
- **Màn hình:** `/admin/genres`.
- **API:** `GET /api/admin/genres/tree`, `POST /api/admin/genres`, `PUT /api/admin/genres/{id}`, `DELETE /api/admin/genres/{id}`, `GET /api/genres/tree`.
- **Luồng:**
  1. Xem cây nhiều cấp kèm số sách mỗi nhánh.
  2. Thêm thể loại gốc hoặc con.
  3. Sửa tên, mô tả, biểu tượng, màu, bật/tắt.
  4. Kéo-thả để đổi thể loại cha.
  5. Xoá thể loại trống.
- **Quy tắc:** tên không trùng giữa các thể loại cùng cha; không tạo vòng lặp cha-con; không xoá khi còn thể loại con hoặc còn sách; tắt một thể loại thì cả nhánh con ẩn khỏi cây công khai.
- **File:** `controller/book/AdminGenreController.java`, `controller/book/GenreController.java`, `service/book/impl/GenreServiceImpl.java`, `features/admin/pages/AdminGenresPage.jsx`.

### 2.2 Quản lý tác giả
- **Ai dùng:** LIBRARIAN+ (theo backend). **Không có trang quản lý tác giả trên giao diện.**
- **Màn hình:** không có. Ô tác giả trong form sách ở `/admin/books` chỉ gợi ý tên; tên mới được tạo khi lưu sách.
- **API:** `GET /api/admin/authors`, `GET /api/admin/authors/{id}`, `POST /api/admin/authors`, `PUT /api/admin/authors/{id}`, `DELETE /api/admin/authors/{id}`.
- **Luồng:**
  1. Tìm tác giả theo tên, mỗi người kèm số sách.
  2. Thêm mới, hoặc đổi tên (tên trên các sách của tác giả được cập nhật theo).
  3. Xoá tác giả không còn sách.
- **Quy tắc:** tên không trùng (không phân biệt hoa thường và dấu); một sách có nhiều tác giả, giữ đúng thứ tự.
- **File:** `controller/book/AdminAuthorController.java`, `service/book/impl/AuthorServiceImpl.java`, `features/admin/components/BookFormDialog.jsx`.

### 2.3 Quản lý sách và tồn kho
- **Ai dùng:** ADMIN.
- **Màn hình:** `/admin/books`.
- **API:** `GET /api/admin/books`, `GET /api/admin/books/{id}`, `POST /api/admin/books`, `PUT /api/admin/books/{id}`, `DELETE /api/admin/books/{id}`, `POST /api/admin/books/{id}/restore`, `PATCH /api/admin/books/{id}/inventory`, `GET /api/admin/books/{id}/activity`, `POST /api/admin/books/cover`.
- **Luồng:**
  1. Tìm, lọc (kể cả sách đang ẩn).
  2. Thêm hoặc sửa sách: ISBN, tên, tác giả, nhà xuất bản, năm, ngôn ngữ, mô tả, thể loại, ảnh bìa (tải lên hoặc link).
  3. Chỉnh tổng số bản ở thao tác riêng.
  4. Ẩn sách (không xoá thật) hoặc hiện lại.
  5. Xem lịch sử tồn kho và ai đang mượn.
- **Quy tắc:** ISBN không trùng; tổng số bản 0–10000 và không thấp hơn số đang cho mượn; chỉ ẩn được sách không còn bản nào đang mượn; mọi thay đổi số bản (tạo, chỉnh, mất) được ghi lịch sử.
- **File:** `controller/book/AdminBookController.java`, `service/book/impl/BookServiceImpl.java`, `service/book/impl/BookActivityServiceImpl.java`, `features/admin/pages/AdminBooksPage.jsx`.

### 2.4 Tra cứu sách
- **Ai dùng:** mọi người, kể cả Khách.
- **Màn hình:** `/`, `/books`, `/books/:id`.
- **API:** `GET /api/books`, `GET /api/books/{id}`, `GET /api/books/popular`, `GET /api/books/authors`, `GET /api/books/year-range`, `GET /api/genres/tree`, `GET /api/covers/{name}`.
- **Luồng:**
  1. Trang chủ hiện thể loại, sách phổ biến và sách khác.
  2. Gõ tên, tác giả hoặc ISBN để tìm.
  3. Lọc theo thể loại, tác giả, còn sách, năm xuất bản; phân trang.
  4. Mở chi tiết sách (số bản còn, thể loại, mô tả, sách liên quan).
- **Quy tắc:** chỉ hiện sách đang bật; lọc thể loại gồm cả thể loại con; tối đa 50 dòng một trang; "phổ biến" là sách được mượn nhiều nhất trong 30 ngày gần nhất.
- **File:** `controller/book/BookController.java`, `service/book/impl/BookServiceImpl.java`, `features/catalog/`.

## Nhóm 3. Mượn trả

Ba giới hạn mượn giống nhau cho mọi bạn đọc, đặt bằng cấu hình (`application.yml`, `.env.example`):

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `LOAN_MAX_ACTIVE` | Số sách được giữ cùng lúc | 2 |
| `LOAN_PERIOD_DAYS` | Số ngày mỗi lượt mượn và mỗi lần gia hạn | 14 |
| `LOAN_MAX_RENEWALS` | Số lần gia hạn mỗi lượt | 1 |

"Hôm nay" tính theo múi giờ thư viện `app.zone` (mặc định `Asia/Ho_Chi_Minh`); thời điểm lưu trong DB theo UTC. Một lượt mượn **quá hạn** khi chưa trả và hôm nay đã qua ngày hạn.

### 3.1 Cho mượn sách
- **Ai dùng:** LIBRARIAN+. Bạn đọc không tự mượn online, phải đến quầy.
- **Màn hình:** `/desk` (chọn bạn đọc rồi cho mượn), `/desk/loans` (nút tạo lượt mượn).
- **API:** `GET /api/desk/members`, `GET /api/desk/members/{userId}`, `GET /api/books`, `POST /api/desk/loans`.
- **Luồng:**
  1. Tìm bạn đọc theo tên hoặc email.
  2. Xem giới hạn mượn, sách đang giữ và phạt của người đó.
  3. Chọn sách.
  4. Hệ thống kiểm tra điều kiện, trừ một bản trên kệ, ghi thủ thư cho mượn.
  5. Hạn trả = hôm nay + `LOAN_PERIOD_DAYS`.
- **Quy tắc:** từ chối nếu tài khoản bị khoá, đang mượn chính cuốn đó, có sách quá hạn, nợ phạt **lớn hơn** ngưỡng chặn, đã đủ `LOAN_MAX_ACTIVE`, hết bản hoặc sách đang ẩn.
- **File:** `controller/loan/DeskController.java`, `service/loan/impl/LoanServiceImpl.java`, `service/loan/impl/BorrowingRules.java`, `features/desk/`.

### 3.2 Nhận trả sách
- **Ai dùng:** LIBRARIAN+.
- **Màn hình:** `/desk`, `/desk/loans`.
- **API:** `POST /api/desk/loans/{id}/return`.
- **Luồng:**
  1. Chọn lượt mượn đang mở.
  2. Chọn tình trạng Tốt / Hư hỏng / Mất (không chọn thì là Tốt); trang hiện trước số phạt nếu trễ.
  3. Lưu ngày trả, tình trạng, thủ thư nhận.
  4. Nếu trễ, chốt khoản phạt trong cùng giao dịch.
  5. Sách trả về kệ; sách mất thì trừ tổng số bản và ghi lịch sử.
- **Quy tắc:** mỗi lượt chỉ trả một lần; trả trễ bị phạt trễ ở cả ba tình trạng; **không thu phí hư hỏng hay mất sách**.
- **File:** `controller/loan/DeskController.java`, `service/loan/impl/LoanServiceImpl.java`, `features/desk/components/LoanActionDialogs.jsx`.

### 3.3 Theo dõi và gia hạn lượt mượn
- **Ai dùng:** bạn đọc (sách của mình); LIBRARIAN+ (mọi lượt, tại quầy).
- **Màn hình:** `/me/loans`, `/desk/loans`, `/desk`.
- **API:** `GET /api/me/loans`, `GET /api/me/loans/limits`, `POST /api/me/loans/{id}/renew`, `GET /api/desk/loans`, `POST /api/desk/loans/{id}/renew`.
- **Luồng:**
  1. Xem sách đang mượn, hạn trả và lịch sử.
  2. Thủ thư lọc theo Tất cả / Đang mượn / Quá hạn / Đã trả, theo tên và khoảng ngày mượn.
  3. Bấm gia hạn.
  4. Hạn mới = **hạn cũ** + `LOAN_PERIOD_DAYS` (gia hạn sớm không mất ngày).
- **Quy tắc:** chỉ gia hạn lượt chưa trả, chưa quá hạn (ngày đúng hạn vẫn được), chưa hết `LOAN_MAX_RENEWALS`. Gia hạn **không** kiểm tra nợ phạt hay tài khoản bị khoá. Bạn đọc gọi vào lượt của người khác nhận lỗi "không tìm thấy".
- **File:** `controller/loan/MeLoanController.java`, `controller/loan/DeskController.java`, `service/loan/impl/LoanServiceImpl.java`, `entity/Loan.java`, `features/loans/`.

## Nhóm 4. Phạt

Công thức (`util/FineCalculator.java`): `phạt = min(max(0, số ngày trễ − số ngày ân hạn) × mức mỗi ngày, mức tối đa)`. Đơn vị tiền là VND.

### 4.1 Tính phạt
- **Ai dùng:** hệ thống tự tính; bạn đọc xem phạt của mình.
- **Màn hình:** `/me/fines`; thủ thư thấy phạt trong `/desk` và `/desk/loans`.
- **API:** `GET /api/me/fines`.
- **Luồng:**
  1. Mỗi ngày (mặc định 00:05, biến `FINE_ACCRUAL_CRON`) job quét các lượt quá hạn.
  2. Tạo hoặc tăng khoản phạt **ngay cả khi sách chưa trả**.
  3. Khi nhận trả, chốt số tiền đến ngày trả.
  4. Bạn đọc thấy các khoản phạt, số tạm tính của sách đang quá hạn, tổng nợ và cảnh báo nếu bị chặn mượn.
- **Quy tắc:** chạy lại nhiều lần không cộng dồn; số phạt không bao giờ giảm (kể cả khi admin hạ mức phạt); khoản đã miễn không tăng nữa; khoản đã trả đủ mà phát sinh thêm ngày trễ thì quay lại "chưa trả"; mỗi lượt mượn tối đa một khoản phạt.
- **File:** `service/fine/impl/FineAccrualJob.java`, `service/fine/impl/FineServiceImpl.java`, `util/FineCalculator.java`, `entity/Fine.java`, `controller/fine/MeFineController.java`, `features/fines/pages/MyFinesPage.jsx`.

### 4.2 Thu tiền phạt tại quầy
- **Ai dùng:** ADMIN (thủ thư không thu được).
- **Màn hình:** `/admin/fines`.
- **API:** `GET /api/admin/fines`, `GET /api/admin/fines/summary`, `GET /api/admin/fines/{id}`, `POST /api/admin/fines/{id}/payments`.
- **Luồng:**
  1. Xem tổng còn nợ, đã thu trong tháng, đã miễn.
  2. Lọc và mở một khoản phạt.
  3. Ghi nhận số tiền, phương thức (tiền mặt / chuyển khoản), ghi chú.
  4. Hệ thống tạo mã biên nhận; trả đủ thì khoản chuyển "đã trả".
- **Quy tắc:** được trả một phần, không vượt số còn nợ; không thu khoản đã trả hoặc đã miễn; không có thanh toán online.
- **File:** `controller/fine/AdminFineController.java`, `service/fine/impl/FinePaymentServiceImpl.java`, `features/admin/pages/AdminFinesPage.jsx`, `features/admin/components/FineDialogs.jsx`.

### 4.3 Miễn phạt
- **Ai dùng:** ADMIN.
- **Màn hình:** `/admin/fines`.
- **API:** `POST /api/admin/fines/{id}/waive`.
- **Luồng:** chọn khoản chưa trả, nhập lý do, xác nhận; khoản chuyển "đã miễn".
- **Quy tắc:** bắt buộc có lý do; chỉ miễn phần còn nợ, tiền đã thu giữ nguyên; khoản đã trả đủ hoặc đã miễn thì từ chối; ghi lại người và thời điểm miễn. Miễn khi sách chưa trả thì khoản đó không tăng thêm nữa.
- **File:** `controller/fine/AdminFineController.java`, `service/fine/impl/FineServiceImpl.java`.

### 4.4 Cấu hình quy tắc phạt
- **Ai dùng:** ADMIN.
- **Màn hình:** `/admin/policy`; cũng có thẻ quy tắc ngay trong `/admin/fines`.
- **API:** `GET /api/admin/policy`, `PUT /api/admin/policy`.
- **Luồng:** xem bốn giá trị (phạt mỗi ngày, ngày ân hạn, mức tối đa, ngưỡng nợ chặn mượn), sửa, lưu.
- **Quy tắc:** không số âm, ân hạn tối đa 30 ngày; giá trị nằm trong DB, đổi không cần khởi động lại. Ba giới hạn mượn **không** sửa được ở đây.
- **File:** `controller/policy/AdminPolicyController.java`, `service/policy/impl/PolicyServiceImpl.java`, `features/admin/pages/AdminPolicyPage.jsx`, `features/admin/components/FineRulesCard.jsx`.

## Nhóm 5. Email thông báo

### 5.1 Nhắc hạn trả
- **Ai dùng:** hệ thống gửi; người nhận là bạn đọc.
- **Màn hình:** không có trang riêng; bật/tắt ở `/me`, tab Thông báo.
- **API:** `PUT /api/me/notifications` (cài đặt).
- **Luồng:**
  1. Mỗi ngày (mặc định 08:00, `REMINDER_CRON`) job tìm sách sắp đến hạn và quá hạn.
  2. "Sắp đến hạn": còn từ 0 đến `REMINDER_DAYS_BEFORE` ngày (mặc định 2), gửi một lần cho mỗi hạn trả.
  3. "Quá hạn": gửi mỗi ngày một lần cho tới khi trả.
  4. Ghi nhật ký đã nhắc rồi đưa email vào hàng đợi.
- **Quy tắc:** bỏ qua người đã tắt nhắc hạn hoặc tài khoản bị khoá; không gửi trùng trong ngày.
- **File:** `service/loan/impl/LoanReminderJob.java`, `service/loan/impl/LoanReminderServiceImpl.java`.

### 5.2 Gửi email qua hàng đợi
- **Ai dùng:** nội bộ hệ thống (nhắc hạn, đặt lại mật khẩu).
- **Màn hình / API:** không có.
- **Luồng:**
  1. Nghiệp vụ lưu DB xong mới đưa email vào RabbitMQ (hàng đợi `library.email.send`).
  2. Bộ nhận gửi qua SMTP.
  3. Lỗi thì thử lại (cấu hình `max-attempts: 4`, giãn cách từ 5 giây, nhân 3, tối đa 1 phút).
  4. Hết lượt thì chuyển sang hàng đợi lỗi `library.email.dead` để xem lại.
- **Quy tắc:** người dùng không phải chờ gửi email; khi phát triển, email được Mailpit bắt lại.
- **File:** `service/email/impl/EmailServiceImpl.java`, `service/email/impl/EmailConsumer.java`, `config/RabbitConfig.java`.

---

## Phụ lục: tiện ích ngoài BFD (không cộng vào 17)

| Tiện ích | Mô tả |
|---|---|
| Chuông thông báo | Chỉ ở giao diện (`components/layout/NotificationBell.jsx`): dựng lại từ sách đang mượn và phạt (`GET /api/me/loans`, `GET /api/me/fines`); báo sách quá hạn, đến hạn trong 3 ngày, và nợ phạt. Tắt "nhắc hạn" thì ẩn phần sách, vẫn báo phạt. Không có trạng thái đã đọc |
| Thống kê cá nhân, sách phổ biến | `GET /api/me/stats` (số sách đã trả), `GET /api/books/popular` |
| Ảnh bìa và ảnh đại diện | `GET /api/covers/{name}`, `GET /api/avatars/{name}` (`controller/common/ImageController.java`) |
| Tạo admin đầu tiên | Lúc khởi động, nếu chưa có ADMIN nào, dùng biến `ADMIN_EMAIL` và `ADMIN_PASSWORD`; email đã đăng ký thì nâng tài khoản đó lên ADMIN (`config/AdminBootstrap.java`) |

## Chênh lệch giữa tài liệu và code

Chỉ ghi nhận, chưa sửa gì.

1. **Thời điểm tạo khoản phạt.** `DESIGN.md` Phụ lục B và C mô tả khoản phạt được tạo khi trả trễ, còn lúc chưa trả chỉ hiện số tạm tính. Code (`FineAccrualJob`) tạo khoản phạt thật mỗi ngày khi sách chưa trả, nên khoản đó đã tính vào nợ chặn mượn và admin thu hoặc miễn được. Mục 1.2 và BFD 4.1 của chính `DESIGN.md` thì khớp code.
2. **Danh sách API thiếu** (`DESIGN.md` Phụ lục D): `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` và toàn bộ `/api/admin/authors`.
3. **Quản lý tác giả (2.2) không có giao diện.** Thủ thư được phép ở backend nhưng không có trang nào; giao diện chỉ gọi GET để gợi ý trong form sách, mà form này chỉ ADMIN vào được.
4. **Chuông thông báo** (`DESIGN.md` 1.2) chỉ là phần giao diện, không có API hay bảng thông báo.
5. **Số migration.** Đầu `DESIGN.md` ghi V33 (đúng với code), Phụ lục A ghi "V1 → V23".
6. **Cấu trúc backend.** `CLAUDE.md` nói mỗi tính năng một package (có `payment`); code chia theo lớp (`controller`, `service`, …) rồi mới theo tính năng, không có package `payment`.

### Điểm đáng chú ý khi đọc code (chưa chạy thử)

- Email đưa vào hàng đợi **sau** khi đã ghi "đã nhắc". Nếu RabbitMQ đang tắt, lỗi chỉ được ghi log và email nhắc đó không được gửi lại (chú thích trong `LoanReminderJob` chỉ đúng với lỗi trước khi lưu).
- Với sách quá hạn chưa trả mà khoản phạt đã được miễn, cả danh sách tại quầy (`FineServiceImpl.amountsFor`) lẫn trang `/me/fines` (danh sách `estimated` trong `FineServiceImpl.myFines`) vẫn hiện số tạm tính, và hộp thoại nhận trả nói sẽ ghi phạt, trong khi khoản đã miễn thực tế không đổi.

## Phần lấy từ tài liệu hoặc chưa kiểm chứng

- Cách chia nhóm, mã và tên 17 chức năng lấy từ `DESIGN.md` mục 2. Số 22 use case cũng lấy từ tài liệu.
- Mô tả luồng và quy tắc dựa trên đọc code; **không chạy ứng dụng, không gọi API thật**. Ràng buộc ở tầng DB (khoá, CHECK, UNIQUE) không được đối chiếu lại với từng migration.
- Số lần thử lại email lấy từ `application.yml`, chưa quan sát lúc chạy.
- Không đọc `.env`; các giá trị nêu trên là mặc định, hệ thống đang chạy có thể đặt khác.
