# Tài liệu thiết kế – Hệ thống quản lý thư viện

> Cập nhật: 2026-12-16 · Khớp với mã nguồn và CSDL ở migration **V33**.
> Cách cài đặt và chạy: xem [README.md](../README.md).

## Mục lục

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
   - [1.1 Mục tiêu](#11-mục-tiêu)
   - [1.2 Phạm vi](#12-phạm-vi)
   - [1.3 Tác nhân](#13-tác-nhân)
   - [1.4 Quy ước mã hóa dùng chung](#14-quy-ước-mã-hóa-dùng-chung)
2. [Sơ đồ phân rã chức năng (BFD)](#2-sơ-đồ-phân-rã-chức-năng-bfd)
3. [Sơ đồ luồng dữ liệu (DFD)](#3-sơ-đồ-luồng-dữ-liệu-dfd)
   - [3.1 Ký hiệu và danh mục](#31-ký-hiệu-và-danh-mục)
   - [3.2 DFD mức ngữ cảnh](#32-dfd-mức-ngữ-cảnh)
   - [3.3 DFD mức 0](#33-dfd-mức-0)
   - [3.4 DFD mức 1 – Tiến trình 3.0 Quản lý mượn trả](#34-dfd-mức-1--tiến-trình-30-quản-lý-mượn-trả)
   - [3.5 DFD mức 1 – Tiến trình 4.0 Quản lý phạt](#35-dfd-mức-1--tiến-trình-40-quản-lý-phạt)
   - [3.6 DFD mức 1 – Tiến trình 5.0 Gửi email thông báo](#36-dfd-mức-1--tiến-trình-50-gửi-email-thông-báo)
   - [3.7 Kiểm tra cân bằng giữa các mức](#37-kiểm-tra-cân-bằng-giữa-các-mức)
4. [Sơ đồ thực thể – liên kết (ERD)](#4-sơ-đồ-thực-thể--liên-kết-erd)
   - [4.1 Sơ đồ](#41-sơ-đồ)
   - [4.2 Giải thích các mối quan hệ](#42-giải-thích-các-mối-quan-hệ)
5. [Mô hình quan hệ](#5-mô-hình-quan-hệ)
   - [5.1 Lược đồ quan hệ](#51-lược-đồ-quan-hệ)
   - [5.2 Chuẩn hóa 3NF](#52-chuẩn-hóa-3nf)
   - [5.3 Mô tả chi tiết từng bảng](#53-mô-tả-chi-tiết-từng-bảng)
6. [Sơ đồ Use Case](#6-sơ-đồ-use-case)
   - [6.1 Danh sách use case](#61-danh-sách-use-case)
   - [6.2 Sơ đồ](#62-sơ-đồ)
   - [6.3 Đặc tả use case](#63-đặc-tả-use-case)
7. [Phụ lục](#7-phụ-lục)
   - [A. Công nghệ và quyết định kỹ thuật](#a-công-nghệ-và-quyết-định-kỹ-thuật)
   - [B. Vòng đời trạng thái](#b-vòng-đời-trạng-thái)
   - [C. Quy tắc nghiệp vụ và cách đảm bảo](#c-quy-tắc-nghiệp-vụ-và-cách-đảm-bảo)
   - [D. Danh sách API](#d-danh-sách-api)

---

## 1. Tổng quan hệ thống

### 1.1 Mục tiêu

Xây dựng ứng dụng web giúp một thư viện quản lý sách, bạn đọc và việc mượn trả:

- **Bạn đọc** tự tra cứu sách, theo dõi sách đang mượn, tự gia hạn, xem tiền phạt; được nhắc hạn trả qua email.
- **Thủ thư** cho mượn và nhận trả tại quầy nhanh, đúng quy tắc: kiểm tra quyền mượn, tính hạn trả, tính phạt tự động.
- **Quản trị viên** quản lý danh mục, người dùng và tiền phạt, đổi quy tắc phạt mà không cần sửa code.
- Dữ liệu luôn nhất quán khi nhiều quầy thao tác cùng lúc: không cho mượn quá số bản, không trả một lượt hai lần.

### 1.2 Phạm vi

**Trong phạm vi**

| Nhóm | Nội dung |
|---|---|
| Tài khoản | Đăng ký, đăng nhập (JWT + refresh token trong cookie), đổi mật khẩu, quên / đặt lại mật khẩu qua email, hồ sơ, ảnh đại diện; phân quyền 3 vai trò; khóa/mở khóa tài khoản |
| Danh mục | Sách (ISBN, bìa, mô tả), nhiều tác giả theo thứ tự, tồn kho theo **số lượng bản** của mỗi đầu sách, cây thể loại nhiều cấp, một sách thuộc nhiều thể loại |
| Lưu thông | Cho mượn tại quầy, nhận trả (ghi tình trạng Tốt / Hư hỏng / Mất), gia hạn online và tại quầy. Giới hạn mượn như nhau cho mọi bạn đọc, đặt bằng cấu hình |
| Phạt | Phạt trả trễ theo quy tắc cấu hình được, tích lũy mỗi ngày khi sách còn chưa trả; thu tiền tại quầy (tiền mặt, chuyển khoản), miễn phạt; nợ vượt ngưỡng thì chặn mượn |
| Tổng quan quản trị | Trang `/admin`, chỉ ADMIN: 6 số liệu (đầu sách đang hiện, bạn đọc, đang mượn, quá hạn, nợ phạt chưa thu, đã thu tháng này), lượt mượn gần đây, sách mượn nhiều 30 ngày; không biểu đồ |
| Thông báo | Email nhắc sắp đến hạn và quá hạn mỗi ngày, email đặt lại mật khẩu, gửi qua hàng đợi RabbitMQ (thử lại, hàng đợi lỗi); chuông thông báo trong ứng dụng |

**Ngoài phạm vi**

- Đặt trước / giữ sách, gói thành viên, thanh toán online, đánh giá, danh sách yêu thích, báo cáo / thống kê nâng cao (biểu đồ, xu hướng), xuất CSV, đăng nhập Google.
- Quản lý từng bản sách theo mã vạch; đa tiền tệ (chỉ dùng VND).
- Thu phí hư hỏng hoặc mất sách: chỉ ghi nhận tình trạng và trừ kho, không tạo khoản phí.

### 1.3 Tác nhân

| Tác nhân | Loại | Mô tả |
|---|---|---|
| Khách | Người | Chưa đăng nhập. Tra cứu sách, đăng ký tài khoản, yêu cầu đặt lại mật khẩu |
| Bạn đọc (MEMBER) | Người | Có mọi quyền của Khách, cộng thêm các thao tác của chính mình: xem sách đang mượn, gia hạn, xem tiền phạt, sửa hồ sơ |
| Thủ thư (LIBRARIAN) | Người | Có mọi quyền của Bạn đọc, cộng thêm thao tác tại quầy: cho mượn, nhận trả, gia hạn hộ; quản lý tác giả |
| Quản trị viên (ADMIN) | Người | Có mọi quyền của Thủ thư, cộng thêm quản trị sách, thể loại, người dùng, tiền phạt và quy tắc phạt |
| Đồng hồ hệ thống | Hệ thống | Kích hoạt hai việc hằng ngày theo giờ thư viện: tích lũy phạt (`FineAccrualJob`, mặc định 00:05) và gửi email nhắc hạn (`LoanReminderJob`, mặc định 08:00) |
| Máy chủ email (SMTP) | Hệ thống ngoài | Nhận email từ hệ thống và chuyển tới hộp thư bạn đọc. Khi phát triển dùng Mailpit |

Quan hệ kế thừa vai trò: `ADMIN ⊃ LIBRARIAN ⊃ MEMBER` (Spring `RoleHierarchy`). Trong DFD, **Khách và Bạn đọc gộp thành một tác nhân ngoài "Bạn đọc / Khách"** để sơ đồ gọn hơn; trong sơ đồ Use Case hai tác nhân này được tách riêng.

### 1.4 Quy ước mã hóa dùng chung

Các mô hình trong tài liệu dùng chung một bộ mã để dễ đối chiếu:

| Mô hình | Mã | Đối chiếu |
|---|---|---|
| BFD | Chức năng cấp 1: `1`…`5`; cấp 2: `1.1`, `1.2`… | Chức năng `n` ↔ tiến trình DFD `n.0`; chức năng `n.m` ↔ tiến trình mức 1 `n.m` |
| DFD | Tiến trình `1.0`…`5.0`, `3.1`…; kho `D1`…`D13` | Kho ↔ bảng ERD ([mục 3.1](#31-ký-hiệu-và-danh-mục)) |
| ERD / Mô hình quan hệ | Tên bảng tiếng Anh, không dấu, dạng `snake_case` | Đúng tên bảng trong CSDL |
| Use Case | `UC01`…`UC22` | Mỗi use case ghi mã chức năng BFD ([mục 6.1](#61-danh-sách-use-case)) |

---

## 2. Sơ đồ phân rã chức năng (BFD)

Sơ đồ gồm 3 cấp: cấp 0 là toàn hệ thống, cấp 1 là 5 nhóm chức năng, cấp 2 là các chức năng chi tiết.

```mermaid
graph TD
    F0["HỆ THỐNG QUẢN LÝ THƯ VIỆN"]

    F0 --> F1["1. Quản lý tài khoản<br/>và người dùng"]
    F0 --> F2["2. Quản lý<br/>danh mục sách"]
    F0 --> F3["3. Quản lý<br/>mượn trả"]
    F0 --> F4["4. Quản lý<br/>phạt"]
    F0 --> F5["5. Gửi email<br/>thông báo"]

    F1 --> F11["1.1 Đăng ký, đăng nhập,<br/>đăng xuất"]
    F1 --> F12["1.2 Quản lý<br/>hồ sơ cá nhân"]
    F1 --> F13["1.3 Quên và đặt lại<br/>mật khẩu"]
    F1 --> F14["1.4 Quản lý người dùng<br/>(vai trò, khóa)"]

    F2 --> F21["2.1 Quản lý<br/>thể loại"]
    F2 --> F22["2.2 Quản lý<br/>tác giả"]
    F2 --> F23["2.3 Quản lý sách<br/>và tồn kho"]
    F2 --> F24["2.4 Tra cứu sách"]

    F3 --> F31["3.1 Cho mượn sách"]
    F3 --> F32["3.2 Nhận trả sách"]
    F3 --> F33["3.3 Theo dõi và<br/>gia hạn lượt mượn"]

    F4 --> F41["4.1 Tính phạt"]
    F4 --> F42["4.2 Thu tiền phạt<br/>tại quầy"]
    F4 --> F43["4.3 Miễn phạt"]
    F4 --> F44["4.4 Cấu hình<br/>quy tắc phạt"]

    F5 --> F51["5.1 Nhắc hạn trả"]
    F5 --> F52["5.2 Gửi email<br/>qua hàng đợi"]
```

**Mô tả chức năng**

| Mã | Chức năng | Mô tả | Tác nhân |
|---|---|---|---|
| 1 | Quản lý tài khoản và người dùng | Danh tính, phiên đăng nhập, hồ sơ và quyền của mọi người dùng | Tất cả |
| 1.1 | Đăng ký, đăng nhập, đăng xuất | Tạo tài khoản bạn đọc; đăng nhập cấp access token 15 phút và refresh token 7 ngày (cookie HttpOnly, xoay vòng); đăng xuất thu hồi token | Khách, Bạn đọc, Thủ thư, QTV |
| 1.2 | Quản lý hồ sơ cá nhân | Sửa họ tên, điện thoại, địa chỉ, ảnh đại diện; đổi mật khẩu; bật/tắt nhắc hạn trả | Bạn đọc |
| 1.3 | Quên và đặt lại mật khẩu | Gửi link đặt lại qua email (hết hạn sau 15 phút, dùng một lần); đặt mật khẩu mới thì đăng xuất mọi phiên | Khách |
| 1.4 | Quản lý người dùng | Tìm và lọc người dùng (vai trò, trạng thái); xem sách đang mượn, nợ phạt, lịch sử; đổi vai trò; khóa/mở khóa (khóa thì đăng xuất mọi phiên) | QTV |
| 2 | Quản lý danh mục sách | Thông tin sách, tác giả, thể loại và số bản có trong kho | QTV, Thủ thư, Khách |
| 2.1 | Quản lý thể loại | Cây thể loại nhiều cấp: thêm, sửa (tên, mô tả, biểu tượng, màu, bật/tắt), kéo-thả đổi cha (chặn tạo vòng), xóa khi không còn con và sách | QTV |
| 2.2 | Quản lý tác giả | Thêm, sửa, xóa tác giả (không xóa được tác giả còn sách); một sách có nhiều tác giả theo thứ tự | Thủ thư |
| 2.3 | Quản lý sách và tồn kho | Thêm, sửa, ẩn/hiện sách; chỉnh tổng số bản (không thấp hơn số đang mượn); xem lịch sử tồn kho và người đang mượn | QTV |
| 2.4 | Tra cứu sách | Tìm theo tên, tác giả, ISBN; lọc thể loại, tình trạng còn sách, năm; xem chi tiết | Khách, Bạn đọc |
| 3 | Quản lý mượn trả | Giao sách, nhận sách và các thao tác trên lượt mượn | Thủ thư, Bạn đọc |
| 3.1 | Cho mượn sách | Kiểm tra quyền mượn; lấy một bản trên kệ; hạn trả = hôm nay + `LOAN_PERIOD_DAYS` | Thủ thư |
| 3.2 | Nhận trả sách | Ghi ngày trả và tình trạng (Tốt / Hư hỏng / Mất); trả trễ thì chốt khoản phạt; bản sách về kệ; sách mất thì trừ kho | Thủ thư |
| 3.3 | Theo dõi và gia hạn lượt mượn | Xem sách đang mượn và lịch sử; gia hạn thêm `LOAN_PERIOD_DAYS` ngày nếu chưa quá hạn và chưa hết `LOAN_MAX_RENEWALS` lượt | Bạn đọc, Thủ thư |
| 4 | Quản lý phạt | Tiền phạt trả trễ và các khoản thu | Bạn đọc, QTV, Đồng hồ |
| 4.1 | Tính phạt | `min(max(0, số ngày trễ − ân hạn) × mức/ngày, mức tối đa)`; tính lại mỗi ngày khi sách còn chưa trả và chốt khi nhận trả | Hệ thống, Đồng hồ |
| 4.2 | Thu tiền phạt tại quầy | QTV ghi nhận tiền mặt hoặc chuyển khoản cho một khoản, được thu một phần; khoản trả đủ thành "đã trả" | QTV |
| 4.3 | Miễn phạt | QTV miễn phần còn nợ, có ghi lý do | QTV |
| 4.4 | Cấu hình quy tắc phạt | Mức phạt mỗi ngày, số ngày ân hạn, mức phạt tối đa, ngưỡng nợ chặn mượn | QTV |
| 5 | Gửi email thông báo | Email gửi tới bạn đọc, không làm chậm thao tác của người dùng | Đồng hồ, Máy chủ email |
| 5.1 | Nhắc hạn trả | Mỗi ngày: email "sắp đến hạn" (trong `REMINDER_DAYS_BEFORE` ngày tới) và "quá hạn"; không gửi trùng; tôn trọng cài đặt nhắc hạn của bạn đọc | Đồng hồ |
| 5.2 | Gửi email qua hàng đợi | Email được xếp vào hàng đợi RabbitMQ sau khi transaction thành công; gửi SMTP lỗi thì thử lại, hết lượt thì chuyển vào hàng đợi lỗi | Máy chủ email |

---

## 3. Sơ đồ luồng dữ liệu (DFD)

### 3.1 Ký hiệu và danh mục

**Ký hiệu trong các sơ đồ Mermaid**

| Thành phần | Hình vẽ | Ví dụ |
|---|---|---|
| Tác nhân ngoài | Hình chữ nhật | `Thủ thư` |
| Tiến trình | Hình tròn, có số hiệu | `3.1 Cho mượn sách` |
| Kho dữ liệu | Hình trụ, có mã `D` | `D9 Lượt mượn` |
| Luồng dữ liệu | Mũi tên có tên. Mũi tên hai chiều = vừa đọc vừa ghi cùng một luồng | `Lượt mượn` |

**Danh mục kho dữ liệu và bảng ERD tương ứng**

| Kho | Tên | Bảng trong ERD |
|---|---|---|
| D1 | Người dùng | `users` |
| D2 | Phiên đăng nhập | `refresh_tokens` |
| D3 | Mã đặt lại mật khẩu | `password_reset_tokens` |
| D4 | Thể loại | `genres`, `book_genres` |
| D5 | Tác giả | `authors`, `book_authors` |
| D6 | Sách | `books` |
| D7 | Lịch sử tồn kho | `book_inventory_events` |
| D8 | Chính sách | `library_policy` |
| D9 | Lượt mượn | `loans` |
| D10 | Phạt | `fines` |
| D11 | Giao dịch phạt | `fine_payments`, `fine_payment_items` |
| D12 | Nhật ký nhắc hạn | `loan_email_reminders` |
| D13 | Hàng đợi email | *không phải bảng*: hàng đợi RabbitMQ `library.email` |

Cả 15 bảng của ERD đều thuộc đúng một kho dữ liệu (D1–D12). D13 là kho tạm của hệ thống hàng đợi: email nằm đó cho tới khi gửi xong.

Giới hạn mượn (`LOAN_MAX_ACTIVE`, `LOAN_PERIOD_DAYS`, `LOAN_MAX_RENEWALS`) là **tham số cấu hình** của ứng dụng, không lưu trong CSDL, nên không vẽ thành kho.

### 3.2 DFD mức ngữ cảnh

Toàn hệ thống là một tiến trình duy nhất (số `0`). Mỗi mũi tên gom các luồng cùng chiều giữa một tác nhân và hệ thống; tên từng luồng được liệt kê trên nhãn mũi tên.

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    QTV["Quản trị viên"]
    DH["Đồng hồ hệ thống"]
    MCE["Máy chủ email"]
    P0(("0<br/>HỆ THỐNG<br/>QUẢN LÝ<br/>THƯ VIỆN"))

    BD -->|"Thông tin đăng ký, đăng nhập, hồ sơ<br/>Yêu cầu đặt lại mật khẩu<br/>Tiêu chí tra cứu<br/>Yêu cầu gia hạn<br/>Yêu cầu xem phạt"| P0
    P0 -->|"Phiên đăng nhập, hồ sơ<br/>Kết quả tra cứu<br/>Sách đang mượn, hạn trả mới<br/>Tiền phạt"| BD

    TT -->|"Thông tin đăng nhập<br/>Thông tin tác giả<br/>Yêu cầu cho mượn, nhận trả, gia hạn"| P0
    P0 -->|"Phiên đăng nhập<br/>Phiếu mượn, phạt tạm tính"| TT

    QTV -->|"Thông tin đăng nhập<br/>Vai trò, trạng thái tài khoản<br/>Thông tin sách, thể loại, tồn kho<br/>Khoản thu tại quầy, quyết định miễn phạt<br/>Quy tắc phạt"| P0
    P0 -->|"Phiên đăng nhập<br/>Danh sách người dùng<br/>Danh sách khoản phạt"| QTV

    DH -->|"Tín hiệu tích lũy phạt<br/>Tín hiệu nhắc hạn"| P0
    P0 -->|"Email"| MCE
```

### 3.3 DFD mức 0

Mức 0 phân rã tiến trình `0` thành 5 tiến trình, mỗi tiến trình tương ứng một chức năng cấp 1 của BFD. Để dễ đọc, **mức 0 được vẽ thành hai hình của cùng một sơ đồ**:
- **Hình 3a**: tiến trình với tác nhân ngoài, và luồng giữa các tiến trình.
- **Hình 3b**: tiến trình với kho dữ liệu.

**Hình 3a – Mức 0: tiến trình, tác nhân ngoài và luồng giữa các tiến trình**

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    QTV["Quản trị viên"]
    DH["Đồng hồ hệ thống"]
    MCE["Máy chủ email"]

    P1(("1.0<br/>Quản lý tài khoản<br/>và người dùng"))
    P2(("2.0<br/>Quản lý<br/>danh mục sách"))
    P3(("3.0<br/>Quản lý<br/>mượn trả"))
    P4(("4.0<br/>Quản lý<br/>phạt"))
    P5(("5.0<br/>Gửi email<br/>thông báo"))

    BD -->|"Thông tin đăng ký, đăng nhập, hồ sơ; yêu cầu đặt lại mật khẩu"| P1
    P1 -->|"Phiên đăng nhập, hồ sơ"| BD
    BD -->|"Tiêu chí tra cứu"| P2
    P2 -->|"Kết quả tra cứu"| BD
    BD -->|"Yêu cầu gia hạn"| P3
    P3 -->|"Sách đang mượn, hạn trả mới"| BD
    BD -->|"Yêu cầu xem phạt"| P4
    P4 -->|"Tiền phạt"| BD

    TT -->|"Thông tin đăng nhập"| P1
    P1 -->|"Phiên đăng nhập"| TT
    TT -->|"Thông tin tác giả"| P2
    TT -->|"Yêu cầu cho mượn, nhận trả, gia hạn"| P3
    P3 -->|"Phiếu mượn, phạt tạm tính"| TT

    QTV -->|"Thông tin đăng nhập; vai trò, trạng thái tài khoản"| P1
    P1 -->|"Phiên đăng nhập; danh sách người dùng"| QTV
    QTV -->|"Thông tin sách, thể loại, tồn kho"| P2
    QTV -->|"Khoản thu tại quầy, quyết định miễn phạt; quy tắc phạt"| P4
    P4 -->|"Danh sách khoản phạt"| QTV

    DH -->|"Tín hiệu tích lũy phạt"| P4
    DH -->|"Tín hiệu nhắc hạn"| P5
    P5 -->|"Email"| MCE

    P3 -->|"Lượt mượn trả trễ"| P4
    P1 -->|"Email đặt lại mật khẩu"| P5
```

**Hình 3b – Mức 0: tiến trình và kho dữ liệu**

```mermaid
flowchart LR
    P1(("1.0<br/>Quản lý tài khoản<br/>và người dùng"))
    P2(("2.0<br/>Quản lý<br/>danh mục sách"))
    P3(("3.0<br/>Quản lý<br/>mượn trả"))
    P4(("4.0<br/>Quản lý<br/>phạt"))
    P5(("5.0<br/>Gửi email<br/>thông báo"))

    D1[("D1 Người dùng")]
    D2[("D2 Phiên đăng nhập")]
    D3[("D3 Mã đặt lại mật khẩu")]
    D4[("D4 Thể loại")]
    D5[("D5 Tác giả")]
    D6[("D6 Sách")]
    D7[("D7 Lịch sử tồn kho")]
    D8[("D8 Chính sách")]
    D9[("D9 Lượt mượn")]
    D10[("D10 Phạt")]
    D11[("D11 Giao dịch phạt")]
    D12[("D12 Nhật ký nhắc hạn")]
    D13[("D13 Hàng đợi email")]

    P1 <-->|"Thông tin tài khoản"| D1
    P1 <-->|"Phiên đăng nhập"| D2
    P1 <-->|"Mã đặt lại mật khẩu"| D3
    D9 -->|"Số sách đang mượn"| P1
    D10 -->|"Nợ phạt"| P1

    P2 <-->|"Cây thể loại, thể loại của sách"| D4
    P2 <-->|"Tác giả của sách"| D5
    P2 <-->|"Thông tin sách, số bản"| D6
    P2 -->|"Thay đổi tồn kho"| D7
    D9 -->|"Người đang mượn"| P2

    P3 <-->|"Lượt mượn"| D9
    P3 <-->|"Số bản trên kệ"| D6
    P3 -->|"Sự kiện mất sách"| D7
    D1 -->|"Trạng thái tài khoản"| P3
    D8 -->|"Ngưỡng chặn mượn"| P3
    D10 -->|"Tổng nợ phạt"| P3

    P4 <-->|"Quy tắc phạt"| D8
    P4 <-->|"Khoản phạt"| D10
    P4 <-->|"Giao dịch phạt"| D11
    D9 -->|"Lượt mượn quá hạn"| P4
    D1 -->|"Thông tin bạn đọc"| P4

    D9 -->|"Lượt mượn sắp đến hạn / quá hạn"| P5
    D1 -->|"Email, cài đặt nhắc hạn"| P5
    D6 -->|"Tên sách"| P5
    P5 <-->|"Nhật ký nhắc hạn"| D12
    P5 <-->|"Email chờ gửi"| D13
```

Mức 1 được vẽ cho **ba tiến trình nghiệp vụ chính**: 3.0 (mượn trả), 4.0 (phạt) và 5.0 (gửi email). Ở mức 1, các tiến trình khác của mức 0 xuất hiện như nguồn hoặc đích của luồng (vẽ hình chữ nhật nét đứt).

### 3.4 DFD mức 1 – Tiến trình 3.0 Quản lý mượn trả

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    X4["4.0 Quản lý phạt"]

    P31(("3.1<br/>Cho mượn sách"))
    P32(("3.2<br/>Nhận trả sách"))
    P33(("3.3<br/>Theo dõi và<br/>gia hạn lượt mượn"))

    D1[("D1 Người dùng")]
    D6[("D6 Sách")]
    D7[("D7 Lịch sử tồn kho")]
    D8[("D8 Chính sách")]
    D9[("D9 Lượt mượn")]
    D10[("D10 Phạt")]

    TT -->|"Yêu cầu cho mượn"| P31
    P31 -->|"Phiếu mượn"| TT
    TT -->|"Yêu cầu nhận trả"| P32
    P32 -->|"Phạt tạm tính"| TT
    TT -->|"Yêu cầu gia hạn"| P33
    BD -->|"Yêu cầu gia hạn"| P33
    P33 -->|"Sách đang mượn, hạn trả mới"| BD

    D1 -->|"Trạng thái tài khoản"| P31
    D8 -->|"Ngưỡng chặn mượn"| P31
    D10 -->|"Tổng nợ phạt"| P31
    P31 <-->|"Số bản trên kệ"| D6
    P31 <-->|"Lượt mượn"| D9

    P32 <-->|"Lượt mượn"| D9
    P32 <-->|"Số bản trên kệ"| D6
    P32 -->|"Sự kiện mất sách"| D7
    P32 -->|"Lượt mượn trả trễ"| X4

    P33 <-->|"Lượt mượn"| D9

    classDef other stroke-dasharray: 5 5
    class X4 other
```

| Tiến trình | Xử lý |
|---|---|
| 3.1 Cho mượn sách | Khóa dòng người dùng rồi dòng sách. Kiểm tra tài khoản không bị khóa, chưa mượn cuốn này, không có lượt quá hạn, nợ ≤ ngưỡng, số đang mượn < `LOAN_MAX_ACTIVE`. Lấy một bản trên kệ (`available_copies − 1`, có điều kiện còn sách). Hạn trả = hôm nay + `LOAN_PERIOD_DAYS` |
| 3.2 Nhận trả sách | Ngày trả là hôm nay. Ghi tình trạng `GOOD`/`DAMAGED`/`LOST`. Trả trễ → phát *Lượt mượn trả trễ* sang 4.0 để chốt khoản phạt. `LOST` → tổng số bản giảm 1 và ghi *Sự kiện mất sách*; các trường hợp còn lại → bản sách về kệ (`available_copies + 1`) |
| 3.3 Theo dõi và gia hạn lượt mượn | Liệt kê sách đang mượn và lịch sử. Gia hạn chỉ khi lượt mượn còn `ACTIVE`, chưa quá hạn và `renew_count` < `LOAN_MAX_RENEWALS`. Hạn mới = hạn cũ + `LOAN_PERIOD_DAYS` |

### 3.5 DFD mức 1 – Tiến trình 4.0 Quản lý phạt

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    QTV["Quản trị viên"]
    DH["Đồng hồ hệ thống"]
    X3["3.0 Quản lý mượn trả"]

    P41(("4.1<br/>Tính phạt"))
    P42(("4.2<br/>Thu tiền phạt<br/>tại quầy"))
    P43(("4.3<br/>Miễn phạt"))
    P44(("4.4<br/>Cấu hình<br/>quy tắc phạt"))

    D1[("D1 Người dùng")]
    D8[("D8 Chính sách")]
    D9[("D9 Lượt mượn")]
    D10[("D10 Phạt")]
    D11[("D11 Giao dịch phạt")]

    X3 -->|"Lượt mượn trả trễ"| P41
    DH -->|"Tín hiệu tích lũy phạt"| P41
    D9 -->|"Lượt mượn quá hạn"| P41
    D8 -->|"Quy tắc phạt"| P41
    P41 <-->|"Khoản phạt"| D10
    BD -->|"Yêu cầu xem phạt"| P41
    P41 -->|"Tiền phạt"| BD

    QTV -->|"Khoản thu tại quầy"| P42
    P42 -->|"Danh sách khoản phạt"| QTV
    D1 -->|"Thông tin bạn đọc"| P42
    P42 <-->|"Khoản phạt"| D10
    P42 <-->|"Giao dịch phạt"| D11

    QTV -->|"Quyết định miễn phạt"| P43
    P43 <-->|"Khoản phạt"| D10

    QTV -->|"Quy tắc phạt"| P44
    P44 <-->|"Quy tắc phạt"| D8

    classDef other stroke-dasharray: 5 5
    class X3 other
```

| Tiến trình | Xử lý |
|---|---|
| 4.1 Tính phạt | `số tiền = min(max(0, số ngày trễ − fine_grace_days) × fine_per_day_minor, fine_cap_minor)`. Mỗi đêm, với mỗi lượt quá hạn: chưa có khoản thì tạo khi số tiền > 0, có rồi thì nâng số ngày trễ, mức/ngày và số tiền lên theo số **tính tới hôm nay**, **không bao giờ hạ** (đổi chính sách sang mức thấp hơn không giảm khoản đã ghi; chạy lại nhiều lần vẫn ra cùng kết quả). Khoản đã miễn giữ nguyên. Khi nhận trả, khoản được tính lần cuối trong cùng transaction rồi giữ nguyên. Bạn đọc xem khoản đang nợ và phạt tạm tính của sách đang quá hạn: tạm tính = max(số đã ghi, công thức), lượt có khoản đã miễn không có tạm tính |
| 4.2 Thu tiền phạt tại quầy | Chỉ khoản `UNPAID`. Phương thức `CASH` hoặc `TRANSFER`; số tiền > 0 và không vượt số còn nợ. Lưu giao dịch `TXN-…` kèm người ghi nhận và ghi chú; khoản trả đủ thành `PAID` |
| 4.3 Miễn phạt | Chỉ khoản `UNPAID`; phần đã trả giữ nguyên, phần còn nợ được miễn → `WAIVED`, có lý do |
| 4.4 Cấu hình quy tắc phạt | Sửa mức phạt mỗi ngày, số ngày ân hạn, mức tối đa, ngưỡng chặn mượn; ghi người sửa và thời điểm |

### 3.6 DFD mức 1 – Tiến trình 5.0 Gửi email thông báo

```mermaid
flowchart LR
    DH["Đồng hồ hệ thống"]
    MCE["Máy chủ email"]
    X1["1.0 Quản lý tài khoản và người dùng"]

    P51(("5.1<br/>Nhắc hạn trả"))
    P52(("5.2<br/>Gửi email<br/>qua hàng đợi"))

    D1[("D1 Người dùng")]
    D6[("D6 Sách")]
    D9[("D9 Lượt mượn")]
    D12[("D12 Nhật ký nhắc hạn")]
    D13[("D13 Hàng đợi email")]

    DH -->|"Tín hiệu nhắc hạn"| P51
    D9 -->|"Lượt mượn sắp đến hạn / quá hạn"| P51
    D1 -->|"Email, cài đặt nhắc hạn"| P51
    D6 -->|"Tên sách"| P51
    P51 <-->|"Nhật ký nhắc hạn"| D12
    P51 -->|"Email nhắc hạn trả"| P52

    X1 -->|"Email đặt lại mật khẩu"| P52
    P52 <-->|"Email chờ gửi"| D13
    P52 -->|"Email"| MCE

    classDef other stroke-dasharray: 5 5
    class X1 other
```

| Tiến trình | Xử lý |
|---|---|
| 5.1 Nhắc hạn trả | Chọn các lượt `ACTIVE` có hạn trả trong `REMINDER_DAYS_BEFORE` ngày tới (*sắp đến hạn*) và các lượt quá hạn (*quá hạn*). Bỏ qua tài khoản bị khóa hoặc đã tắt nhắc hạn. Ghi một dòng nhật ký **trước** khi gửi; dòng đã có thì không gửi nữa: *sắp đến hạn* một lần cho mỗi hạn trả (gia hạn thì có hạn mới), *quá hạn* một lần mỗi ngày |
| 5.2 Gửi email qua hàng đợi | Email chỉ được đưa vào D13 **sau khi** transaction gốc thành công. Bộ nhận lấy từ D13 và gửi SMTP; lỗi thì thử lại tối đa 4 lần (cách 5 giây, nhân 3 mỗi lần), hết lượt thì chuyển sang hàng đợi lỗi `library.email.dead` để xem xét |

### 3.7 Kiểm tra cân bằng giữa các mức

**Ngữ cảnh ↔ Mức 0**: mọi luồng giữa tác nhân và hệ thống ở mức ngữ cảnh đều xuất hiện ở mức 0 với cùng tên. Không có luồng nào thêm vào hoặc mất đi.

| Tác nhân | Luồng ở mức ngữ cảnh | Tiến trình nhận/phát ở mức 0 |
|---|---|---|
| Bạn đọc / Khách | Thông tin đăng ký, đăng nhập, hồ sơ; Yêu cầu đặt lại mật khẩu ↔ Phiên đăng nhập, hồ sơ | 1.0 |
| | Tiêu chí tra cứu ↔ Kết quả tra cứu | 2.0 |
| | Yêu cầu gia hạn ↔ Sách đang mượn, hạn trả mới | 3.0 |
| | Yêu cầu xem phạt ↔ Tiền phạt | 4.0 |
| Thủ thư | Thông tin đăng nhập ↔ Phiên đăng nhập | 1.0 |
| | Thông tin tác giả | 2.0 |
| | Yêu cầu cho mượn, nhận trả, gia hạn ↔ Phiếu mượn, phạt tạm tính | 3.0 |
| Quản trị viên | Thông tin đăng nhập; Vai trò, trạng thái tài khoản ↔ Phiên đăng nhập; Danh sách người dùng | 1.0 |
| | Thông tin sách, thể loại, tồn kho | 2.0 |
| | Khoản thu tại quầy, quyết định miễn phạt; Quy tắc phạt ↔ Danh sách khoản phạt | 4.0 |
| Đồng hồ hệ thống | Tín hiệu tích lũy phạt | 4.0 |
| | Tín hiệu nhắc hạn | 5.0 |
| Máy chủ email | Email | 5.0 |

**Mức 0 ↔ Mức 1**: mọi luồng vào/ra của tiến trình cha ở mức 0 đều có mặt ở sơ đồ con. Một số luồng gộp được tách thành các luồng thành phần:

| Tiến trình cha | Luồng ở mức 0 | Thành phần ở mức 1 |
|---|---|---|
| 3.0 | Yêu cầu cho mượn, nhận trả, gia hạn (Thủ thư →) | Yêu cầu cho mượn → 3.1; Yêu cầu nhận trả → 3.2; Yêu cầu gia hạn → 3.3 |
| | Phiếu mượn, phạt tạm tính (→ Thủ thư) | Phiếu mượn ← 3.1; Phạt tạm tính ← 3.2 |
| | Yêu cầu gia hạn / Sách đang mượn, hạn trả mới (Bạn đọc) | Qua 3.3 |
| | Lượt mượn trả trễ (→ 4.0) | ← 3.2 |
| | Kho D1, D6, D7, D8, D9, D10 | Đủ cả 6 kho, cùng tên luồng |
| 4.0 | Lượt mượn trả trễ (từ 3.0), Tín hiệu tích lũy phạt (Đồng hồ →) | → 4.1 |
| | Yêu cầu xem phạt / Tiền phạt (Bạn đọc) | Qua 4.1 |
| | Khoản thu tại quầy, quyết định miễn phạt; quy tắc phạt (QTV →) | Khoản thu tại quầy → 4.2; Quyết định miễn phạt → 4.3; Quy tắc phạt → 4.4 |
| | Danh sách khoản phạt (→ QTV) | ← 4.2 |
| | Kho D1, D8, D9, D10, D11 | Đủ cả 5 kho, cùng tên luồng |
| 5.0 | Tín hiệu nhắc hạn (Đồng hồ →) | → 5.1 |
| | Email đặt lại mật khẩu (từ 1.0) | → 5.2 |
| | Email (→ Máy chủ email) | ← 5.2 |
| | Kho D1, D6, D9, D12, D13 | Đủ cả 5 kho, cùng tên luồng |

**BFD ↔ DFD**: 5 chức năng cấp 1 của BFD là 5 tiến trình mức 0. Các chức năng cấp 2 của nhóm 3, 4, 5 là các tiến trình mức 1 cùng số hiệu (3.1–3.3, 4.1–4.4, 5.1–5.2).

---

## 4. Sơ đồ thực thể – liên kết (ERD)

### 4.1 Sơ đồ

Ký hiệu bản số của Mermaid: `||` đúng một, `o|` không hoặc một, `}o` không hoặc nhiều, `}|` một hoặc nhiều. Khóa: `PK` khóa chính, `FK` khóa ngoại, `UK` duy nhất.

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone
        varchar address
        varchar avatar_file
        boolean notify_due_reminders
        enum role "MEMBER | LIBRARIAN | ADMIN"
        boolean enabled
        datetime created_at
        datetime updated_at
    }
    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        datetime expires_at
        boolean persistent
        datetime revoked_at
        datetime created_at
    }
    PASSWORD_RESET_TOKENS {
        bigint id PK
        bigint user_id FK
        char token_hash UK
        datetime expires_at
        datetime used_at
        datetime created_at
    }
    GENRES {
        bigint id PK
        varchar name
        bigint parent_id FK
        varchar description
        varchar icon
        varchar color
        boolean active
        datetime created_at
        datetime updated_at
    }
    AUTHORS {
        bigint id PK
        varchar name UK
        datetime created_at
        datetime updated_at
    }
    BOOKS {
        bigint id PK
        char isbn UK
        varchar title
        varchar author "tên các tác giả, để hiển thị"
        varchar publisher
        int published_year
        varchar language
        varchar description
        varchar cover_url
        int total_copies
        int available_copies
        int loan_count
        boolean active
        datetime created_at
        datetime updated_at
    }
    BOOK_GENRES {
        bigint book_id PK, FK
        bigint genre_id PK, FK
    }
    BOOK_AUTHORS {
        bigint book_id PK, FK
        int sort_order PK
        bigint author_id FK
    }
    BOOK_INVENTORY_EVENTS {
        bigint id PK
        bigint book_id FK
        bigint changed_by FK
        int from_total
        int to_total
        enum reason "CREATED | ADJUSTED | LOST"
        datetime created_at
    }
    LIBRARY_POLICY {
        tinyint id PK
        bigint fine_per_day_minor
        int fine_grace_days
        bigint fine_cap_minor
        bigint borrow_block_threshold_minor
        datetime updated_at
        bigint updated_by FK
    }
    LOANS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        bigint issued_by FK
        bigint returned_to FK
        datetime borrowed_at
        date due_date
        datetime returned_at
        int renew_count
        enum status "ACTIVE | RETURNED"
        enum return_condition "GOOD | DAMAGED | LOST"
        bigint version
    }
    LOAN_EMAIL_REMINDERS {
        bigint loan_id PK, FK
        enum kind PK "DUE_SOON | OVERDUE"
        date reminder_date PK
        datetime created_at
    }
    FINES {
        bigint id PK
        bigint loan_id FK, UK
        bigint user_id FK
        int overdue_days
        bigint rate_per_day_minor
        bigint amount_minor
        bigint paid_minor
        enum status "UNPAID | PAID | WAIVED"
        bigint waived_by FK
        datetime waived_at
        varchar waive_reason
        datetime created_at
        bigint version
    }
    FINE_PAYMENTS {
        bigint id PK
        bigint user_id FK
        varchar code UK
        enum method "CASH | TRANSFER (CARD | EWALLET | BANK: dữ liệu cũ)"
        bigint amount_minor
        enum status "SUCCEEDED | FAILED"
        bigint recorded_by FK
        varchar note
        datetime created_at
    }
    FINE_PAYMENT_ITEMS {
        bigint payment_id PK, FK
        bigint fine_id PK, FK
        bigint amount_minor
    }

    USERS ||--o{ REFRESH_TOKENS : "có"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "yêu cầu"
    GENRES |o--o{ GENRES : "là cha của"
    BOOKS ||--o{ BOOK_GENRES : "thuộc"
    GENRES ||--o{ BOOK_GENRES : "chứa"
    BOOKS ||--|{ BOOK_AUTHORS : "do ... viết"
    AUTHORS ||--o{ BOOK_AUTHORS : "viết"
    BOOKS ||--o{ BOOK_INVENTORY_EVENTS : "có lịch sử"
    USERS |o--o{ BOOK_INVENTORY_EVENTS : "thay đổi"
    USERS |o--o{ LIBRARY_POLICY : "cập nhật"
    USERS ||--o{ LOANS : "mượn"
    BOOKS ||--o{ LOANS : "được mượn"
    USERS ||--o{ LOANS : "giao sách"
    USERS |o--o{ LOANS : "nhận trả"
    LOANS ||--o{ LOAN_EMAIL_REMINDERS : "được nhắc"
    LOANS ||--o| FINES : "phát sinh"
    USERS ||--o{ FINES : "chịu"
    USERS |o--o{ FINES : "miễn"
    USERS ||--o{ FINE_PAYMENTS : "trả"
    USERS |o--o{ FINE_PAYMENTS : "ghi nhận"
    FINE_PAYMENTS ||--|{ FINE_PAYMENT_ITEMS : "chia thành"
    FINES ||--o{ FINE_PAYMENT_ITEMS : "được trả bởi"
```

Mermaid chỉ vẽ được quan hệ n-n thông qua thực thể kết hợp (ví dụ `BOOK_GENRES`), nên mỗi quan hệ n-n hiện ra thành hai quan hệ 1-n. Bảng ở mục 4.2 ghi rõ bản số **gốc** của từng quan hệ.

### 4.2 Giải thích các mối quan hệ

| # | Quan hệ | Bản số | Giải thích |
|---|---|---|---|
| R1 | USERS – REFRESH_TOKENS | 1 – n | Một người dùng có nhiều phiên đăng nhập (nhiều thiết bị, mỗi lần xoay vòng tạo token mới); mỗi token thuộc đúng một người. Xóa người dùng thì xóa token |
| R2 | USERS – PASSWORD_RESET_TOKENS | 1 – n | Mỗi lần yêu cầu đặt lại mật khẩu tạo một mã; chỉ mã mới nhất còn dùng được. Xóa người dùng thì xóa mã |
| R3 | GENRES – GENRES (cha – con) | 1 – n (tự tham chiếu) | Một thể loại có nhiều thể loại con; mỗi thể loại có không hoặc một cha. Tên không trùng giữa các anh em; không xóa được thể loại còn con |
| R4 | BOOKS – GENRES | **n – n** | Một sách thuộc nhiều thể loại, một thể loại chứa nhiều sách; tách bảng trung gian `book_genres`. Xóa sách thì xóa liên kết; không xóa được thể loại còn sách |
| R5 | BOOKS – AUTHORS | **n – n** | Một sách có một hoặc nhiều tác giả theo thứ tự (`sort_order`), một tác giả viết nhiều sách; tách bảng trung gian `book_authors`. Mỗi tác giả xuất hiện một lần trong một sách; không xóa được tác giả còn sách |
| R6 | BOOKS – BOOK_INVENTORY_EVENTS | 1 – n | Mỗi lần tạo sách, chỉnh tổng số bản hoặc mất sách khi trả, ghi một sự kiện (từ → thành) |
| R7 | USERS – BOOK_INVENTORY_EVENTS | 0..1 – n | Người thực hiện thay đổi tồn kho (có thể không xác định với dữ liệu cũ) |
| R8 | USERS – LIBRARY_POLICY | 0..1 – n | Người cập nhật chính sách lần cuối. Bảng chính sách chỉ có đúng một dòng |
| R9 | USERS – LOANS (người mượn) | 1 – n | Một bạn đọc có nhiều lượt mượn |
| R10 | BOOKS – LOANS | 1 – n | Một đầu sách được mượn nhiều lần (nhiều bản, nhiều thời điểm) |
| R11 | USERS – LOANS (người giao / người nhận trả) | 1 – n và 0..1 – n | Thủ thư giao sách (bắt buộc) và thủ thư nhận trả (có khi chưa trả) |
| R12 | LOANS – LOAN_EMAIL_REMINDERS | 1 – n | Mỗi email nhắc đã gửi cho một lượt mượn là một dòng; khóa (lượt mượn, loại, ngày) bảo đảm không gửi trùng |
| R13 | LOANS – FINES | **1 – 1** (1 – 0..1) | Mỗi lượt mượn trễ hạn có tối đa một khoản phạt (`loan_id` duy nhất) |
| R14 | USERS – FINES (người chịu / người miễn) | 1 – n và 0..1 – n | Khoản phạt thuộc một bạn đọc; quản trị viên miễn phạt (nếu có) |
| R15 | USERS – FINE_PAYMENTS (người trả / người ghi nhận) | 1 – n và 0..1 – n | Giao dịch thuộc bạn đọc; `recorded_by` là quản trị viên thu tại quầy (NULL chỉ ở các giao dịch online cũ) |
| R16 | FINE_PAYMENTS – FINES | **n – n** | Một khoản có thể được trả qua nhiều giao dịch (thu nhiều lần); một giao dịch online cũ có thể đã trả nhiều khoản. Bảng trung gian `fine_payment_items` lưu số tiền chia cho từng khoản |

---

## 5. Mô hình quan hệ

### 5.1 Lược đồ quan hệ

Quy ước: <u>gạch chân</u> là khóa chính, `#` đứng trước là khóa ngoại. Một thuộc tính vừa là khóa chính vừa là khóa ngoại thì được gạch chân và có `#`.

**Nhóm tài khoản**

- USERS(<u>id</u>, email, password_hash, full_name, phone, address, avatar_file, notify_due_reminders, role, enabled, created_at, updated_at)
- REFRESH_TOKENS(<u>id</u>, #user_id, token_hash, expires_at, persistent, revoked_at, created_at)
- PASSWORD_RESET_TOKENS(<u>id</u>, #user_id, token_hash, expires_at, used_at, created_at)

**Nhóm danh mục**

- GENRES(<u>id</u>, name, #parent_id, description, icon, color, active, created_at, updated_at)
- AUTHORS(<u>id</u>, name, created_at, updated_at)
- BOOKS(<u>id</u>, isbn, title, author, publisher, published_year, language, description, cover_url, total_copies, available_copies, loan_count, active, created_at, updated_at)
- BOOK_GENRES(<u>#book_id</u>, <u>#genre_id</u>) — *bảng trung gian của R4 (n-n)*
- BOOK_AUTHORS(<u>#book_id</u>, <u>sort_order</u>, #author_id) — *bảng trung gian của R5 (n-n), khóa ứng viên (book_id, author_id)*
- BOOK_INVENTORY_EVENTS(<u>id</u>, #book_id, #changed_by, from_total, to_total, reason, created_at)

**Nhóm chính sách**

- LIBRARY_POLICY(<u>id</u>, fine_per_day_minor, fine_grace_days, fine_cap_minor, borrow_block_threshold_minor, updated_at, #updated_by)

**Nhóm lưu thông**

- LOANS(<u>id</u>, #user_id, #book_id, #issued_by, #returned_to, borrowed_at, due_date, returned_at, renew_count, status, return_condition, version)
- LOAN_EMAIL_REMINDERS(<u>#loan_id</u>, <u>kind</u>, <u>reminder_date</u>, created_at)

**Nhóm phạt**

- FINES(<u>id</u>, #loan_id, #user_id, overdue_days, rate_per_day_minor, amount_minor, paid_minor, status, #waived_by, waived_at, waive_reason, created_at, version)
- FINE_PAYMENTS(<u>id</u>, #user_id, code, method, amount_minor, status, #recorded_by, note, created_at)
- FINE_PAYMENT_ITEMS(<u>#payment_id</u>, <u>#fine_id</u>, amount_minor) — *bảng trung gian của R16 (n-n)*

**Quan hệ 1-1 được thể hiện bằng khóa ngoại duy nhất:** R13: `FINES.loan_id` có ràng buộc UNIQUE và NOT NULL.

### 5.2 Chuẩn hóa 3NF

**1NF.** Mọi thuộc tính đều nguyên tố: không có cột chứa danh sách hay nhóm lặp. Các giá trị nhiều phần tử đều được tách thành bảng riêng: thể loại của sách nằm ở `book_genres`, tác giả của sách ở `book_authors`, các khoản phạt mà một giao dịch trả ở `fine_payment_items`. Mọi bảng đều có khóa chính.

**2NF.** Các bảng có khóa chính đơn (`id`) mặc nhiên đạt 2NF. Bốn bảng có khóa ghép đều không có phụ thuộc bộ phận:
- `BOOK_GENRES(book_id, genre_id)`: không có thuộc tính không khóa.
- `BOOK_AUTHORS(book_id, sort_order) → author_id`: tác giả ở vị trí nào phụ thuộc vào **cả** sách lẫn vị trí.
- `FINE_PAYMENT_ITEMS(payment_id, fine_id) → amount_minor`: số tiền chia cho một khoản phụ thuộc vào **cả** giao dịch lẫn khoản phạt.
- `LOAN_EMAIL_REMINDERS(loan_id, kind, reminder_date) → created_at`: thời điểm gửi phụ thuộc vào cả ba thành phần.

**3NF.** Không có thuộc tính không khóa nào phụ thuộc bắc cầu vào khóa qua một thuộc tính không khóa khác. Có vài điểm cần giải thích riêng:

| Điểm cần xét | Kết luận |
|---|---|
| Thông tin người dùng (tên, email) không lặp lại ở `loans`, `fines`… | Chỉ lưu `user_id`; tên được lấy bằng phép kết nối |
| `fines.rate_per_day_minor`, `fines.amount_minor` | Là **giá trị chụp lại** khi tính phạt (mỗi đêm khi sách còn chưa trả, lần cuối khi nhận trả), không phải phụ thuộc hàm vào chính sách hiện tại. Sau khi trả sách, đổi chính sách không làm đổi khoản cũ. Vì vậy đây không phải dư thừa |
| `fines.user_id` (cũng suy ra được từ `loans.user_id`) | Trong bảng `FINES`, `loan_id` là **khóa ứng viên** (UNIQUE), nên `loan_id → user_id` là phụ thuộc vào khóa, không vi phạm 3NF. Giữ cột này để lọc "phạt của tôi" và tính tổng nợ theo người không cần kết nối |
| `books.author` (cũng suy ra được từ `book_authors` + `authors`) | Là chuỗi tên tác giả **lưu sẵn để hiển thị và tìm kiếm** (khử chuẩn có kiểm soát). Ứng dụng ghi lại chuỗi này mỗi khi danh sách tác giả của sách thay đổi, trong cùng transaction |
| `books.available_copies`, `books.loan_count` | Là các giá trị **tổng hợp từ bảng khác**, được lưu sẵn để danh mục và sắp xếp không phải đếm lại ở mỗi lần đọc. Chúng chỉ phụ thuộc vào khóa của `books`. Tính nhất quán: chỉ đổi bằng một câu UPDATE có điều kiện trong cùng transaction với thay đổi gốc, và có ràng buộc CHECK `0 ≤ available ≤ total` |
| Cột sinh tự động `genres.parent_key` | Là chi tiết **cài đặt vật lý** (`GENERATED … STORED`, bằng `IFNULL(parent_id, 0)`) để áp ràng buộc "không trùng tên giữa các anh em" cả ở gốc, vì MySQL coi các giá trị NULL là khác nhau. DB tự tính nên không thể sai lệch; không thuộc mô hình logic nên không có trong lược đồ ở mục 5.1 |

### 5.3 Mô tả chi tiết từng bảng

Quy ước chung: mọi mốc thời gian là `DATETIME(6)`, lưu theo **UTC**. Tiền là `BIGINT` theo **đồng (VND)**, các cột tiền có hậu tố `_minor`. `id` là `BIGINT AUTO_INCREMENT`.

#### USERS – Người dùng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | Mã người dùng |
| email | VARCHAR(255) | NOT NULL, UNIQUE | Email đăng nhập (chữ thường) |
| password_hash | VARCHAR(100) | NOT NULL | Mật khẩu băm BCrypt |
| full_name | VARCHAR(150) | NOT NULL | Họ tên |
| phone | VARCHAR(20) | NULL | Số điện thoại dạng `0xxxxxxxxx` hoặc `+84xxxxxxxxx` |
| address | VARCHAR(255) | NULL | Địa chỉ |
| avatar_file | VARCHAR(64) | NULL | Tên file ảnh đại diện |
| notify_due_reminders | BOOLEAN | NOT NULL, mặc định TRUE | Có nhắc hạn trả (chuông và email) không |
| role | ENUM | NOT NULL, mặc định `MEMBER` | `MEMBER`, `LIBRARIAN`, `ADMIN` |
| enabled | BOOLEAN | NOT NULL, mặc định TRUE | FALSE = bị khóa |
| created_at, updated_at | DATETIME(6) | NOT NULL | Thời điểm tạo / sửa |

#### REFRESH_TOKENS – Phiên đăng nhập
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL, ON DELETE CASCADE | Chủ phiên |
| token_hash | VARCHAR(64) | NOT NULL, UNIQUE | SHA-256 của token, không lưu token gốc |
| expires_at | DATETIME(6) | NOT NULL | Hết hạn (7 ngày) |
| persistent | BOOLEAN | NOT NULL, mặc định TRUE | FALSE = cookie theo phiên trình duyệt (bỏ "Ghi nhớ") |
| revoked_at | DATETIME(6) | NULL | Thời điểm thu hồi (đăng xuất, xoay vòng, khóa tài khoản, đặt lại mật khẩu) |
| created_at | DATETIME(6) | NOT NULL | |

#### PASSWORD_RESET_TOKENS – Mã đặt lại mật khẩu
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL, ON DELETE CASCADE | Chủ tài khoản |
| token_hash | CHAR(64) | NOT NULL, UNIQUE | SHA-256 của mã gửi trong email, không lưu mã gốc |
| expires_at | DATETIME(6) | NOT NULL | Hết hạn (mặc định 15 phút sau khi tạo) |
| used_at | DATETIME(6) | NULL | Lúc đã dùng hoặc bị vô hiệu (có mã mới hơn, mật khẩu đã đổi); khác NULL thì không dùng được nữa |
| created_at | DATETIME(6) | NOT NULL | Dùng để giới hạn tối đa một email mỗi phút |
| | | INDEX(user_id, created_at) | |

#### GENRES – Thể loại
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| name | VARCHAR(100) | NOT NULL, collation `utf8mb4_0900_as_ci` | Tên; phân biệt dấu ("Mã" ≠ "Ma"), không phân biệt hoa thường |
| parent_id | BIGINT | FK → GENRES(id), NULL, ON DELETE RESTRICT | Thể loại cha; NULL = gốc |
| description | VARCHAR(500) | NULL | Mô tả |
| icon | VARCHAR(40) | NULL, chỉ `[a-z0-9-]` | Tên biểu tượng |
| color | VARCHAR(7) | NULL, dạng `#RRGGBB` | Màu |
| active | BOOLEAN | NOT NULL, mặc định TRUE | FALSE = ẩn cả nhánh khỏi danh mục công khai |
| created_at, updated_at | DATETIME(6) | NOT NULL | |
| | | UNIQUE(cha, name) | Không trùng tên giữa các anh em, kể cả ở gốc |

#### AUTHORS – Tác giả
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| name | VARCHAR(255) | NOT NULL, UNIQUE | Tên; collation mặc định không phân biệt dấu và hoa thường ("Nguyen Du" và "Nguyễn Du" là một tác giả) |
| created_at, updated_at | DATETIME(6) | NOT NULL | |

#### BOOKS – Sách
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| isbn | CHAR(13) | NULL, UNIQUE | Luôn lưu dạng ISBN-13 (ISBN-10 được chuyển đổi), có kiểm tra số cuối |
| title | VARCHAR(255) | NOT NULL | Tên sách |
| author | VARCHAR(255) | NOT NULL | Tên các tác giả nối bằng dấu phẩy, ghi lại từ `book_authors` để hiển thị và tìm kiếm |
| publisher | VARCHAR(255) | NULL | Nhà xuất bản |
| published_year | INT | NULL, 1000–2100 | Năm xuất bản |
| language | VARCHAR(50) | NULL | Ngôn ngữ |
| description | VARCHAR(4000) | NULL | Mô tả |
| cover_url | VARCHAR(500) | NULL | Ảnh bìa (http/https, ảnh đã tải lên hoặc ảnh sách mẫu `/seed-covers/{isbn}.jpg`) |
| total_copies | INT | NOT NULL | Tổng số bản |
| available_copies | INT | NOT NULL | Số bản trên kệ |
| loan_count | INT | NOT NULL, mặc định 0 | Số lần được mượn |
| active | BOOLEAN | NOT NULL, mặc định TRUE | FALSE = ẩn (xóa mềm) |
| created_at, updated_at | DATETIME(6) | NOT NULL | |
| | | CHECK `0 ≤ available ≤ total` | Số đang cho mượn = `total − available` |

#### BOOK_GENRES – Sách thuộc thể loại
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| book_id | BIGINT | PK, FK → BOOKS(id) ON DELETE CASCADE | |
| genre_id | BIGINT | PK, FK → GENRES(id) ON DELETE RESTRICT | Không xóa được thể loại còn sách |

#### BOOK_AUTHORS – Tác giả của sách
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| book_id | BIGINT | PK, FK → BOOKS(id) ON DELETE CASCADE | |
| sort_order | INT | PK | Thứ tự tác giả trong sách, 0 = tác giả đầu tiên |
| author_id | BIGINT | FK → AUTHORS(id) ON DELETE RESTRICT, NOT NULL | Không xóa được tác giả còn sách |
| | | UNIQUE(book_id, author_id) | Mỗi tác giả một lần trong một sách |

#### BOOK_INVENTORY_EVENTS – Lịch sử tồn kho
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| changed_by | BIGINT | FK → USERS(id), NULL | Người thay đổi |
| from_total, to_total | INT | NOT NULL | Tổng số bản trước / sau |
| reason | ENUM | NOT NULL | `CREATED`, `ADJUSTED`, `LOST` |
| created_at | DATETIME(6) | NOT NULL | |

#### LIBRARY_POLICY – Chính sách thư viện
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | TINYINT | PK, CHECK id = 1 | Bảng chỉ có một dòng |
| fine_per_day_minor | BIGINT | NOT NULL, ≥ 0, mặc định 5.000 | Tiền phạt mỗi ngày trễ |
| fine_grace_days | INT | NOT NULL, ≥ 0, mặc định 0 | Số ngày ân hạn |
| fine_cap_minor | BIGINT | NOT NULL, ≥ 0, mặc định 100.000 | Mức phạt tối đa một lượt |
| borrow_block_threshold_minor | BIGINT | NOT NULL, ≥ 0, mặc định 50.000 | Nợ vượt mức này thì chặn mượn |
| updated_at | DATETIME(6) | NOT NULL | |
| updated_by | BIGINT | FK → USERS(id), NULL | Người sửa lần cuối |

#### LOANS – Lượt mượn
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | Bạn đọc |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| issued_by | BIGINT | FK → USERS(id), NOT NULL | Thủ thư giao sách |
| returned_to | BIGINT | FK → USERS(id), NULL | Thủ thư nhận trả |
| borrowed_at | DATETIME(6) | NOT NULL | |
| due_date | DATE | NOT NULL | Hạn trả (ngày theo giờ thư viện) |
| returned_at | DATETIME(6) | NULL | |
| renew_count | INT | NOT NULL, ≥ 0 | Số lần đã gia hạn |
| status | ENUM | NOT NULL | `ACTIVE`, `RETURNED`. "Quá hạn" được tính ra (`ACTIVE` và `due_date` < hôm nay), không lưu thành trạng thái |
| return_condition | ENUM | NULL | `GOOD`, `DAMAGED`, `LOST` |
| version | BIGINT | NOT NULL | Khóa lạc quan (không trả hai lần) |

#### LOAN_EMAIL_REMINDERS – Nhật ký email nhắc hạn
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| loan_id | BIGINT | PK, FK → LOANS(id) | |
| kind | ENUM | PK | `DUE_SOON` (sắp đến hạn), `OVERDUE` (quá hạn) |
| reminder_date | DATE | PK | `DUE_SOON`: hạn trả được nhắc; `OVERDUE`: ngày gửi |
| created_at | DATETIME(6) | NOT NULL | Lúc ghi (ngay trước khi xếp email vào hàng đợi) |

#### FINES – Khoản phạt
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| loan_id | BIGINT | FK → LOANS(id), NOT NULL, UNIQUE | Quan hệ 1-1 với lượt mượn |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| overdue_days | INT | NOT NULL, > 0 | Số ngày trễ tính tới lần tính gần nhất |
| rate_per_day_minor | BIGINT | NOT NULL | Mức phạt/ngày ở lần tính gần nhất |
| amount_minor | BIGINT | NOT NULL, > 0 | Số tiền phạt |
| paid_minor | BIGINT | NOT NULL, 0 ≤ paid ≤ amount | Đã trả |
| status | ENUM | NOT NULL | `UNPAID`, `PAID`, `WAIVED` |
| waived_by | BIGINT | FK → USERS(id), NULL | |
| waived_at | DATETIME(6) | NULL | |
| waive_reason | VARCHAR(500) | NULL | |
| created_at | DATETIME(6) | NOT NULL | |
| version | BIGINT | NOT NULL | Khóa lạc quan |

#### FINE_PAYMENTS – Giao dịch thanh toán phạt
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | Người trả |
| code | VARCHAR(32) | NOT NULL, UNIQUE | Mã giao dịch `TXN-yyyyMMdd-XXXXXX` |
| method | ENUM | NOT NULL | Tại quầy: `CASH`, `TRANSFER`. `CARD`, `EWALLET`, `BANK` chỉ có ở các giao dịch online cũ |
| amount_minor | BIGINT | NOT NULL, > 0 | |
| status | ENUM | NOT NULL | `SUCCEEDED`; `FAILED` chỉ có ở các lần thử online cũ |
| recorded_by | BIGINT | FK → USERS(id), NULL | Quản trị viên ghi nhận tại quầy; NULL ở giao dịch online cũ |
| note | VARCHAR(500) | NULL | Ghi chú tại quầy |
| created_at | DATETIME(6) | NOT NULL | |

#### FINE_PAYMENT_ITEMS – Phân bổ giao dịch vào khoản phạt
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| payment_id | BIGINT | PK, FK → FINE_PAYMENTS(id) ON DELETE CASCADE | |
| fine_id | BIGINT | PK, FK → FINES(id) | |
| amount_minor | BIGINT | NOT NULL, > 0 | Phần tiền dành cho khoản này |

---

## 6. Sơ đồ Use Case

### 6.1 Danh sách use case

| Mã | Use case | Tác nhân chính | Chức năng BFD |
|---|---|---|---|
| UC01 | Tra cứu sách | Khách | 2.4 |
| UC02 | Đăng ký tài khoản | Khách | 1.1 |
| UC03 | Đăng nhập, đăng xuất | Bạn đọc (và các vai trò kế thừa) | 1.1 |
| UC04 | Quên và đặt lại mật khẩu | Khách | 1.3 |
| UC05 | Cập nhật hồ sơ, đổi mật khẩu | Bạn đọc | 1.2 |
| UC06 | Theo dõi và gia hạn sách đang mượn | Bạn đọc, Thủ thư | 3.3 |
| UC07 | Xem tiền phạt | Bạn đọc | 4.1 |
| UC08 | Cho mượn sách | Thủ thư | 3.1 |
| UC09 | Nhận trả sách | Thủ thư | 3.2 |
| UC10 | Quản lý tác giả | Thủ thư | 2.2 |
| UC11 | Quản lý sách và tồn kho | Quản trị viên | 2.3 |
| UC12 | Quản lý thể loại | Quản trị viên | 2.1 |
| UC13 | Quản lý người dùng | Quản trị viên | 1.4 |
| UC14 | Thu tiền phạt tại quầy | Quản trị viên | 4.2 |
| UC15 | Miễn phạt | Quản trị viên | 4.3 |
| UC16 | Cấu hình quy tắc phạt | Quản trị viên | 4.4 |
| UC17 | Tích lũy phạt hằng ngày | Đồng hồ hệ thống | 4.1 |
| UC18 | Gửi email nhắc hạn trả | Đồng hồ hệ thống | 5.1 |
| UC19 | Kiểm tra quyền mượn | (được include) | 3.1 |
| UC20 | Tính phạt trả trễ | (được include) | 4.1 |
| UC21 | Gửi email qua hàng đợi | (được include); Máy chủ email | 5.2 |
| UC22 | Ghi nhận mất sách | (extend) | 3.2 |

Mỗi chức năng cấp 2 trong BFD đều có ít nhất một use case. Chức năng 5.2 là xử lý nội bộ nên chỉ xuất hiện dưới dạng use case được include (UC21).

### 6.2 Sơ đồ

Mermaid không có loại sơ đồ Use Case riêng, nên sơ đồ được vẽ bằng `flowchart` theo quy ước sau:
- Tác nhân: hình chữ nhật.
- Use case: hình bầu dục.
- Khung hệ thống: hộp `subgraph`.
- `«include»` / `«extend»`: mũi tên nét đứt có nhãn.
- Kế thừa giữa các tác nhân: mũi tên đậm có nhãn "kế thừa".

Để sơ đồ dễ đọc, nội dung được chia thành bốn hình.

**Hình 6a – Kế thừa giữa các tác nhân**

```mermaid
flowchart BT
    BD["Bạn đọc"] ==>|kế thừa| KH["Khách"]
    TT["Thủ thư"] ==>|kế thừa| BD
    QTV["Quản trị viên"] ==>|kế thừa| TT
```

**Hình 6b – Khách và Bạn đọc**

```mermaid
flowchart LR
    KH["Khách"]
    BD["Bạn đọc"]
    MCE["Máy chủ email"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC01(["UC01 Tra cứu sách"])
        UC02(["UC02 Đăng ký tài khoản"])
        UC03(["UC03 Đăng nhập, đăng xuất"])
        UC04(["UC04 Quên và đặt lại mật khẩu"])
        UC05(["UC05 Cập nhật hồ sơ, đổi mật khẩu"])
        UC06(["UC06 Theo dõi và gia hạn sách đang mượn"])
        UC07(["UC07 Xem tiền phạt"])
        UC21(["UC21 Gửi email qua hàng đợi"])
    end

    KH --- UC01
    KH --- UC02
    KH --- UC04
    BD --- UC03
    BD --- UC05
    BD --- UC06
    BD --- UC07

    UC04 -.->|«include»| UC21
    UC21 --- MCE
```

**Hình 6c – Thủ thư và Quản trị viên**

```mermaid
flowchart LR
    TT["Thủ thư"]
    QTV["Quản trị viên"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC06(["UC06 Theo dõi và gia hạn sách đang mượn"])
        UC08(["UC08 Cho mượn sách"])
        UC09(["UC09 Nhận trả sách"])
        UC10(["UC10 Quản lý tác giả"])
        UC11(["UC11 Quản lý sách và tồn kho"])
        UC12(["UC12 Quản lý thể loại"])
        UC13(["UC13 Quản lý người dùng"])
        UC14(["UC14 Thu tiền phạt tại quầy"])
        UC15(["UC15 Miễn phạt"])
        UC16(["UC16 Cấu hình quy tắc phạt"])
        UC19(["UC19 Kiểm tra quyền mượn"])
        UC20(["UC20 Tính phạt trả trễ"])
        UC22(["UC22 Ghi nhận mất sách"])
    end

    TT --- UC06
    TT --- UC08
    TT --- UC09
    TT --- UC10
    QTV --- UC11
    QTV --- UC12
    QTV --- UC13
    QTV --- UC14
    QTV --- UC15
    QTV --- UC16

    UC08 -.->|«include»| UC19
    UC09 -.->|«include»| UC20
    UC22 -.->|«extend»| UC09
```

**Hình 6d – Đồng hồ hệ thống**

```mermaid
flowchart LR
    DH["Đồng hồ hệ thống"]
    MCE["Máy chủ email"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC17(["UC17 Tích lũy phạt hằng ngày"])
        UC18(["UC18 Gửi email nhắc hạn trả"])
        UC20(["UC20 Tính phạt trả trễ"])
        UC21(["UC21 Gửi email qua hàng đợi"])
    end

    DH --- UC17
    DH --- UC18

    UC17 -.->|«include»| UC20
    UC18 -.->|«include»| UC21
    UC21 --- MCE
```

Giải thích các quan hệ include và extend:
- **UC08 «include» UC19**: cho mượn luôn kiểm tra quyền mượn (tài khoản không bị khóa, chưa mượn cuốn này, không quá hạn, nợ ≤ ngưỡng, số đang mượn < `LOAN_MAX_ACTIVE`).
- **UC09, UC17 «include» UC20**: nhận trả chốt khoản phạt lần cuối; tích lũy hằng đêm tính lại khoản phạt của sách đang quá hạn. Cả hai dùng chung một công thức.
- **UC04, UC18 «include» UC21**: email đặt lại mật khẩu và email nhắc hạn đều đi qua hàng đợi.
- **UC22 «extend» UC09**: chỉ xảy ra khi thủ thư chọn tình trạng "Mất".

### 6.3 Đặc tả use case

#### UC08 – Cho mượn sách

| Mục | Nội dung |
|---|---|
| Tên | Cho mượn sách |
| Mã | UC08 (chức năng 3.1, tiến trình DFD 3.1) |
| Tác nhân | Thủ thư (Quản trị viên kế thừa) |
| Mô tả | Thủ thư giao một bản sách trên kệ cho bạn đọc tại quầy |
| Tiền điều kiện | Thủ thư đã đăng nhập; bạn đọc có tài khoản |
| Luồng chính | 1. Thủ thư mở **Quầy thủ thư** (hoặc **Mượn / Trả** → **Cho mượn**), tìm và chọn bạn đọc.<br/>2. Hệ thống hiển thị số sách đang mượn / `LOAN_MAX_ACTIVE`, nợ phạt và cảnh báo nếu bạn đọc đang bị chặn.<br/>3. Thủ thư chọn sách còn bản trên kệ và xác nhận.<br/>4. Hệ thống khóa dòng người dùng rồi dòng sách (thứ tự khóa cố định để tránh deadlock).<br/>5. Hệ thống thực hiện **UC19 Kiểm tra quyền mượn**: tài khoản không bị khóa; chưa mượn cuốn này; không có lượt quá hạn; nợ phạt ≤ ngưỡng; số đang mượn < `LOAN_MAX_ACTIVE`.<br/>6. Hệ thống lấy một bản trên kệ bằng UPDATE có điều kiện (`available_copies − 1` khi còn sách), tăng `loan_count`, tạo lượt mượn `ACTIVE` với hạn trả = hôm nay + `LOAN_PERIOD_DAYS`.<br/>7. Hệ thống báo "Đã cho mượn" và hiển thị hạn trả. |
| Luồng thay thế | Không có. |
| Ngoại lệ | **5a.** Tài khoản bị khóa → `ACCOUNT_DISABLED`.<br/>**5b.** Đang mượn cuốn này → `ALREADY_BORROWING`.<br/>**5c.** Có sách quá hạn → `HAS_OVERDUE_LOANS`.<br/>**5d.** Nợ phạt vượt ngưỡng → `FINES_BLOCK_BORROWING`.<br/>**5e.** Đã mượn đủ số sách → `LOAN_LIMIT_REACHED`.<br/>**6a.** Hết bản trên kệ (quầy khác vừa cho mượn bản cuối) → `NO_COPIES_AVAILABLE`; sách đã bị ẩn → `BOOK_NOT_AVAILABLE`. Không có gì được ghi. |
| Hậu điều kiện | Có một lượt mượn `ACTIVE` mới; số bản trên kệ giảm 1 và vẫn thỏa CHECK `0 ≤ available ≤ total` |

#### UC09 – Nhận trả sách

| Mục | Nội dung |
|---|---|
| Tên | Nhận trả sách |
| Mã | UC09 (chức năng 3.2, tiến trình DFD 3.2) |
| Tác nhân | Thủ thư (Quản trị viên kế thừa) |
| Mô tả | Thủ thư nhận lại sách bạn đọc trả tại quầy, ghi tình trạng sách; hệ thống chốt phạt nếu trễ và đưa sách về kệ |
| Tiền điều kiện | Thủ thư đã đăng nhập; lượt mượn đang ở trạng thái `ACTIVE` |
| Luồng chính | 1. Thủ thư mở **Mượn / Trả**, tìm lượt mượn và bấm **Nhận trả**.<br/>2. Hệ thống hiển thị ngày trả (hôm nay, không sửa được), hạn trả và **phạt tạm tính**.<br/>3. Thủ thư chọn tình trạng **Tốt** hoặc **Hư hỏng** rồi xác nhận.<br/>4. Hệ thống khóa dòng sách, đọc lại lượt mượn, chuyển sang `RETURNED`, ghi `returned_at`, `returned_to`, `return_condition`.<br/>5. Hệ thống thực hiện **UC20 Tính phạt trả trễ** trong cùng transaction: tạo khoản phạt `UNPAID`, hoặc cập nhật lần cuối khoản đã tích lũy từ trước.<br/>6. Hệ thống đưa bản sách về kệ (`available_copies + 1`).<br/>7. Hệ thống báo "Đã nhận trả" và cập nhật danh sách. |
| Luồng thay thế | **3a. Sách bị mất (UC22):** thủ thư chọn **Mất**; ở bước 6, hệ thống giảm `total_copies` đi 1 và ghi sự kiện kho `LOST` thay vì đưa sách về kệ. Phạt trễ hạn (nếu có) vẫn được tính.<br/>**5a.** Trả đúng hạn hoặc còn trong số ngày ân hạn: không có khoản phạt. |
| Ngoại lệ | **4a.** Lượt mượn đã được trả (ví dụ hai quầy cùng bấm) → `409 LOAN_ALREADY_RETURNED`; chỉ một lần trả thành công nhờ khóa dòng và `version`.<br/>**4b.** Lượt mượn không tồn tại → 404. |
| Hậu điều kiện | Lượt mượn `RETURNED`; có khoản phạt nếu trả trễ; tồn kho đã cập nhật |

#### UC04 – Quên và đặt lại mật khẩu

| Mục | Nội dung |
|---|---|
| Tên | Quên và đặt lại mật khẩu |
| Mã | UC04 (chức năng 1.3) |
| Tác nhân | Khách (chính); Máy chủ email (phụ) |
| Mô tả | Người dùng quên mật khẩu nhận link qua email để đặt mật khẩu mới |
| Tiền điều kiện | Không cần đăng nhập |
| Luồng chính | 1. Người dùng bấm **Quên mật khẩu** ở trang đăng nhập và nhập email.<br/>2. Hệ thống luôn trả lời "Nếu email tồn tại, link đã được gửi" (`202`), để không lộ email nào đã đăng ký.<br/>3. Nếu email thuộc một tài khoản đang hoạt động và chưa có yêu cầu nào trong 1 phút qua: hệ thống vô hiệu các mã cũ, tạo mã ngẫu nhiên 32 byte, lưu **SHA-256** của mã với hạn 15 phút.<br/>4. Hệ thống thực hiện **UC21**: sau khi lưu xong, email chứa link `…/reset-password?token=…` được đưa vào hàng đợi.<br/>5. Người dùng mở link, nhập mật khẩu mới (8 ký tự đến 72 byte).<br/>6. Hệ thống đánh dấu mã đã dùng bằng một câu UPDATE có điều kiện (chưa dùng, chưa hết hạn), đổi mật khẩu, vô hiệu các mã khác và **thu hồi mọi refresh token**.<br/>7. Người dùng đăng nhập bằng mật khẩu mới. |
| Luồng thay thế | **3a.** Email không tồn tại, tài khoản bị khóa hoặc vừa yêu cầu trong 1 phút: không làm gì, trả lời như bước 2. |
| Ngoại lệ | **6a.** Mã sai, đã dùng, đã hết hạn, hoặc hai yêu cầu dùng cùng một link → `400 INVALID_RESET_TOKEN`; chỉ một yêu cầu thành công. |
| Hậu điều kiện | Mật khẩu đã đổi; mọi phiên đăng nhập cũ bị đăng xuất; link không dùng lại được |

#### UC18 – Gửi email nhắc hạn trả

| Mục | Nội dung |
|---|---|
| Tên | Gửi email nhắc hạn trả |
| Mã | UC18 (chức năng 5.1, tiến trình DFD 5.1) |
| Tác nhân | Đồng hồ hệ thống (chính); Máy chủ email (phụ) |
| Mô tả | Mỗi ngày, hệ thống email cho bạn đọc có sách sắp đến hạn hoặc đã quá hạn |
| Tiền điều kiện | Đến giờ `REMINDER_CRON` (mặc định 08:00 giờ thư viện) |
| Luồng chính | 1. Đồng hồ kích hoạt `LoanReminderJob`.<br/>2. Hệ thống lấy các lượt `ACTIVE` có hạn trả từ hôm nay tới `REMINDER_DAYS_BEFORE` ngày tới (*sắp đến hạn*), rồi các lượt quá hạn.<br/>3. Với từng lượt (mỗi lượt một transaction): đọc lại lượt mượn và bạn đọc; bỏ qua nếu không còn đúng loại, tài khoản bị khóa hoặc bạn đọc đã tắt nhắc hạn.<br/>4. Hệ thống ghi một dòng `loan_email_reminders` (lượt mượn, loại, ngày).<br/>5. Hệ thống thực hiện **UC21**: email được xếp vào hàng đợi sau khi transaction thành công; bộ nhận gửi qua SMTP. |
| Luồng thay thế | **4a.** Dòng nhật ký đã có (đã nhắc hạn trả này, hoặc đã nhắc quá hạn hôm nay) → không gửi. |
| Ngoại lệ | **3a.** Lỗi ở một lượt → ghi log, transaction của lượt đó rollback (không có dòng nhật ký), lần chạy sau thử lại; các lượt khác không bị ảnh hưởng.<br/>**5a.** SMTP lỗi → thử lại tối đa 4 lần, sau đó email chuyển vào hàng đợi lỗi `library.email.dead`. |
| Hậu điều kiện | Mỗi lượt cần nhắc có đúng một email cho mỗi hạn trả (sắp đến hạn) hoặc mỗi ngày (quá hạn) |

---

## 7. Phụ lục

### A. Công nghệ và quyết định kỹ thuật

| Chủ đề | Quyết định |
|---|---|
| Backend | Java 17, Spring Boot 4.0.9, Spring Security, Spring Data JPA, Bean Validation, Maven |
| CSDL | MySQL 8.4 trong Docker; schema do Flyway quản lý (V1 → V23), Hibernate `ddl-auto=validate`; mức cô lập `READ COMMITTED`; giờ lưu UTC |
| Frontend | React 19 + Vite, Redux Toolkit, React Router, Axios, MUI, Tailwind CSS, lucide-react, motion |
| Xác thực | Access token JWT (HS256, 15 phút) giữ trong bộ nhớ trình duyệt; refresh token ngẫu nhiên (7 ngày, DB lưu SHA-256) trong cookie HttpOnly, xoay vòng và phát hiện dùng lại; jjwt + `JwtAuthenticationFilter` |
| Vai trò | `ADMIN > LIBRARIAN > MEMBER` (RoleHierarchy); phân quyền theo URL: `/api/me/**`, `/api/desk/**`, `/api/admin/**` |
| Admin đầu tiên | Tạo lúc khởi động từ `ADMIN_EMAIL`/`ADMIN_PASSWORD` nếu DB chưa có admin |
| Tồn kho | Đếm số bản theo đầu sách, không quản lý từng bản / mã vạch |
| Thanh toán | Chỉ tiền phạt, thu tại quầy và quản trị viên ghi nhận thủ công |
| Giới hạn mượn | Như nhau cho mọi bạn đọc, đặt bằng cấu hình `app.loans.*` (`LOAN_MAX_ACTIVE`, `LOAN_PERIOD_DAYS`, `LOAN_MAX_RENEWALS`) |
| Ngôn ngữ | Giao diện và thông báo lỗi tiếng Việt; mã nguồn và comment tiếng Anh |
| Response API | Mọi JSON bọc trong `ApiResponse<T>`: `{success, data, message?, timestamp}` khi thành công; `{success: false, code, message, errors[], timestamp}` khi lỗi (`code` = enum `ErrorCode`, `errors[]` cho lỗi kiểm tra dữ liệu). Ảnh trả thẳng |
| Cấu trúc backend | Phân lớp trong `com.library`: `controller → service (interface) → service/impl → repository → entity`; DTO ở `dto/request`, `dto/response`; Entity → DTO bằng ModelMapper; `config`, `security`, `enums`, `exception`, `util`. Profile `dev` (mặc định) / `prod` |
| Kiểm thử | Không có test tự động trong repo (đồ án môn học); kiểm tra bằng compile, script gọi API trên MySQL tạm và thử tay |

### B. Vòng đời trạng thái

**Lượt mượn (LOANS)**

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE: cho mượn
    ACTIVE --> ACTIVE: gia hạn
    ACTIVE --> RETURNED: nhận trả - Tốt, Hư hỏng hoặc Mất
    RETURNED --> [*]
```

**Khoản phạt (FINES)**

```mermaid
stateDiagram-v2
    direction LR
    [*] --> UNPAID: trả sách trễ
    UNPAID --> UNPAID: trả một phần
    UNPAID --> PAID: trả đủ
    UNPAID --> WAIVED: miễn phần còn nợ
    PAID --> [*]
    WAIVED --> [*]
```

"Quá hạn" của lượt mượn **không phải trạng thái lưu trong DB**: lượt mượn quá hạn khi `status = ACTIVE` và `due_date` < hôm nay (theo giờ thư viện), nên giá trị này không bao giờ bị cũ.

### C. Quy tắc nghiệp vụ và cách đảm bảo

| Quy tắc | Cách đảm bảo |
|---|---|
| Không cho mượn vượt số bản | `UPDATE books SET available_copies = available_copies − 1 … WHERE id = ? AND available_copies > 0`; 0 dòng bị đổi = hết sách. CHECK `0 ≤ available ≤ total` là chốt chặn cuối |
| Thứ tự khóa | Mọi thay đổi tồn kho của một sách khóa dòng `books` trước rồi mới đọc lượt mượn; khi cần khóa cả người dùng thì luôn theo thứ tự `users` → `books` (không deadlock) |
| Mức cô lập | `READ COMMITTED`. Với `REPEATABLE READ` mặc định, transaction đọc snapshot tạo trước lúc chờ khóa, nên "khóa rồi đọc" sẽ đọc dữ liệu cũ |
| Quyền mượn | `BorrowingRules`: không có lượt quá hạn, nợ ≤ `borrow_block_threshold_minor`, chưa mượn cuốn này, số đang mượn < `LOAN_MAX_ACTIVE`; tài khoản không bị khóa. Kiểm tra khi cho mượn |
| Trả đúng một lần | Khóa dòng sách + `@Version` trên `loans`; lần sau trả `409 LOAN_ALREADY_RETURNED` |
| Gia hạn | Lượt `ACTIVE`, chưa quá hạn, `renew_count < LOAN_MAX_RENEWALS`. Hạn mới = hạn cũ + `LOAN_PERIOD_DAYS` |
| Phạt | `min(max(0, ngày trễ − ân hạn) × mức/ngày, mức tối đa)`, tạo cùng transaction với việc trả. Khi chưa trả chỉ hiển thị số tạm tính = max(số đã ghi, công thức `FineCalculator`), bỏ khoản đã miễn |
| Thanh toán phạt | Chỉ thu tại quầy: quản trị viên ghi nhận `CASH`/`TRANSFER`, không vượt số còn nợ; khóa dòng `users` |
| Thể loại | Đổi cha: khóa bảng rồi duyệt tổ tiên, gặp chính mình thì báo `GENRE_CYCLE`; xóa khi còn con → `GENRE_HAS_CHILDREN`, còn sách → `GENRE_IN_USE` |
| Khóa tài khoản | Không tự khóa chính mình; thu hồi mọi refresh token; sách đang mượn vẫn phải trả như thường |
| Giảm tổng số bản | Tổng mới ≥ số đang mượn; phần chênh lệch chỉ trừ vào `available` |
| Danh tính | Luôn lấy từ JWT. Ở `/api/desk/**`, `userId` trong body là bạn đọc được phục vụ; người thao tác lấy từ token và ghi vào `issued_by` / `returned_to` |

### D. Danh sách API

```
AUTH (công khai)
POST /api/auth/register {fullName, email, password, phone?}
POST /api/auth/login {email, password, rememberMe?}      POST /api/auth/refresh      POST /api/auth/logout
POST /api/auth/change-password {currentPassword, newPassword}   (cần đăng nhập)

CÔNG KHAI
GET /api/books?q&genreId&author&availability&yearFrom&yearTo&page&size&sort
GET /api/books/{id}   /api/books/popular   /api/books/authors?q   /api/books/year-range
GET /api/genres/tree   (bỏ qua thể loại tắt)
GET /api/avatars/{file}   GET /api/covers/{file}

BẠN ĐỌC (/api/me/**)
GET|PUT /api/me   PUT /api/me/notifications   POST /api/me/avatar   GET /api/me/stats
GET /api/me/loans?status   GET /api/me/loans/limits   POST /api/me/loans/{id}/renew
GET /api/me/fines

THỦ THƯ (/api/desk/**)
GET  /api/desk/members?q   GET /api/desk/members/{id}   (giới hạn mượn, sách đang mượn, phạt)
GET  /api/desk/loans?tab=ALL|ACTIVE|OVERDUE|RETURNED&userId&q&from&to&page&size&sort
POST /api/desk/loans {userId, bookId}
POST /api/desk/loans/{id}/return {condition?: GOOD|DAMAGED|LOST}   POST /api/desk/loans/{id}/renew

QUẢN TRỊ VIÊN (/api/admin/**)
GET|POST /api/admin/books   GET|PUT|DELETE /api/admin/books/{id}   POST /api/admin/books/{id}/restore
PATCH /api/admin/books/{id}/inventory {totalCopies}   GET /api/admin/books/{id}/activity
POST /api/admin/books/cover (multipart)
GET /api/admin/genres/tree   POST /api/admin/genres   PUT|DELETE /api/admin/genres/{id}
GET /api/admin/users?q&role&status   PATCH /api/admin/users/{id}/role   PATCH /api/admin/users/{id}/status {enabled}
GET /api/admin/fines?status&userId   GET /api/admin/fines/summary   GET /api/admin/fines/{id}
POST /api/admin/fines/{id}/payments {amountMinor, method: CASH|TRANSFER, note}   POST /api/admin/fines/{id}/waive {reason}
GET|PUT /api/admin/policy
```
