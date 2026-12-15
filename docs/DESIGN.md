# Tài liệu thiết kế – Hệ thống quản lý thư viện

> Cập nhật: 2026-12-02 · Khớp với mã nguồn và CSDL ở migration **V23**.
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
   - [3.4 DFD mức 1 – Tiến trình 3.0 Quản lý đặt trước](#34-dfd-mức-1--tiến-trình-30-quản-lý-đặt-trước)
   - [3.5 DFD mức 1 – Tiến trình 4.0 Quản lý mượn trả](#35-dfd-mức-1--tiến-trình-40-quản-lý-mượn-trả)
   - [3.6 DFD mức 1 – Tiến trình 5.0 Quản lý phạt và thanh toán](#36-dfd-mức-1--tiến-trình-50-quản-lý-phạt-và-thanh-toán)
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

Xây dựng ứng dụng web giúp một thư viện quản lý toàn bộ vòng đời của sách và bạn đọc:

- **Bạn đọc** tự tra cứu sách, đặt trước khi sách hết, theo dõi sách đang mượn, tự gia hạn, trả phạt và mua gói thành viên online, đánh giá sách đã đọc.
- **Thủ thư** giao sách và nhận trả tại quầy nhanh, đúng quy tắc: kiểm tra hạn mức, tính hạn trả, tính phạt tự động, xếp hàng chờ công bằng.
- **Quản trị viên** quản lý danh mục, người dùng, gói thành viên, phạt và thanh toán, kiểm duyệt đánh giá, xem thống kê và đổi chính sách mà không cần sửa code.
- Dữ liệu luôn nhất quán khi nhiều quầy thao tác cùng lúc: không cho mượn quá số bản, không trả một lượt hai lần, không chen hàng chờ.

### 1.2 Phạm vi

**Trong phạm vi**

| Nhóm | Nội dung |
|---|---|
| Tài khoản | Đăng ký, đăng nhập (JWT + refresh token trong cookie), hồ sơ, ảnh đại diện; phân quyền 3 vai trò; khóa/mở khóa tài khoản |
| Danh mục | Sách (ISBN, bìa, mô tả), tồn kho theo **số lượng bản** của mỗi đầu sách, cây thể loại nhiều cấp, một sách thuộc nhiều thể loại |
| Lưu thông | Đặt trước có hàng chờ, giữ sách có thời hạn, cho mượn tại quầy, nhận trả (ghi tình trạng Tốt / Hư hỏng / Mất), gia hạn online và tại quầy, nhắc trả |
| Tài chính | Phạt trả trễ theo quy tắc cấu hình được; thanh toán online qua **cổng giả lập**, thu tiền tại quầy, miễn phạt; mua gói thành viên; tra cứu giao dịch, xuất CSV |
| Cộng đồng | Đánh giá sau khi đã trả sách, bình chọn "hữu ích", báo cáo vi phạm, kiểm duyệt; danh sách yêu thích kèm báo khi có sách |
| Quản trị | Dashboard thống kê, cấu hình chính sách (số ngày giữ sách, mức phạt, ngưỡng chặn mượn) |

**Ngoài phạm vi**

- Cổng thanh toán thật (Razorpay, webhook, hoàn tiền). Giao dịch chỉ có hai kết quả: Thành công hoặc Thất bại.
- Quản lý từng bản sách theo mã vạch; bảng tác giả riêng; đa tiền tệ (chỉ dùng VND).
- Đăng nhập Google: mới có cột `google_sub` trong CSDL, chưa có luồng đăng nhập.
- Thu phí hư hỏng hoặc mất sách: chỉ ghi nhận tình trạng và trừ kho, không tạo khoản phí.

### 1.3 Tác nhân

| Tác nhân | Loại | Mô tả |
|---|---|---|
| Khách | Người | Chưa đăng nhập. Tra cứu sách, xem đánh giá, xem gói, đăng ký tài khoản |
| Bạn đọc (MEMBER) | Người | Có mọi quyền của Khách, cộng thêm các thao tác của chính mình: đặt trước, gia hạn, trả phạt, mua gói, đánh giá, yêu thích |
| Thủ thư (LIBRARIAN) | Người | Có mọi quyền của Bạn đọc, cộng thêm thao tác tại quầy: cho mượn, nhận trả, gia hạn hộ, quản lý hàng chờ |
| Quản trị viên (ADMIN) | Người | Có mọi quyền của Thủ thư, cộng thêm quản trị danh mục, người dùng, gói, phạt, thanh toán, đánh giá, thống kê, chính sách |
| Cổng thanh toán (giả lập) | Hệ thống ngoài | Nhận yêu cầu thanh toán và trả kết quả ngay. Thẻ có 4 số cuối `0002` luôn bị từ chối |
| Đồng hồ hệ thống | Hệ thống | Kích hoạt việc hết hạn giữ sách mỗi phút (`HoldExpiryJob`) |

Quan hệ kế thừa vai trò: `ADMIN ⊃ LIBRARIAN ⊃ MEMBER` (Spring `RoleHierarchy`). Trong DFD, **Khách và Bạn đọc gộp thành một tác nhân ngoài "Bạn đọc / Khách"** để sơ đồ gọn hơn; trong sơ đồ Use Case hai tác nhân này được tách riêng.

### 1.4 Quy ước mã hóa dùng chung

Các mô hình trong tài liệu dùng chung một bộ mã để dễ đối chiếu:

| Mô hình | Mã | Đối chiếu |
|---|---|---|
| BFD | Chức năng cấp 1: `1`…`8`; cấp 2: `1.1`, `1.2`… | Chức năng `n` ↔ tiến trình DFD `n.0`; chức năng `n.m` ↔ tiến trình mức 1 `n.m` |
| DFD | Tiến trình `1.0`…`8.0`, `3.1`…; kho `D1`…`D15` | Kho ↔ bảng ERD ([mục 3.1](#31-ký-hiệu-và-danh-mục)) |
| ERD / Mô hình quan hệ | Tên bảng tiếng Anh, không dấu, dạng `snake_case` | Đúng tên bảng trong CSDL |
| Use Case | `UC01`…`UC33` | Mỗi use case ghi mã chức năng BFD ([mục 6.1](#61-danh-sách-use-case)) |

---

## 2. Sơ đồ phân rã chức năng (BFD)

Sơ đồ gồm 3 cấp: cấp 0 là toàn hệ thống, cấp 1 là 8 nhóm chức năng, cấp 2 là các chức năng chi tiết.

```mermaid
graph TD
    F0["HỆ THỐNG QUẢN LÝ THƯ VIỆN"]

    F0 --> F1["1. Quản lý tài khoản<br/>và người dùng"]
    F0 --> F2["2. Quản lý<br/>danh mục sách"]
    F0 --> F3["3. Quản lý<br/>đặt trước"]
    F0 --> F4["4. Quản lý<br/>mượn trả"]
    F0 --> F5["5. Quản lý phạt<br/>và thanh toán"]
    F0 --> F6["6. Quản lý<br/>gói thành viên"]
    F0 --> F7["7. Quản lý đánh giá<br/>và yêu thích"]
    F0 --> F8["8. Thống kê<br/>và cấu hình"]

    F1 --> F11["1.1 Đăng ký, đăng nhập,<br/>đăng xuất"]
    F1 --> F12["1.2 Quản lý<br/>hồ sơ cá nhân"]
    F1 --> F13["1.3 Quản lý người dùng<br/>(vai trò, khóa)"]

    F2 --> F21["2.1 Quản lý<br/>thể loại"]
    F2 --> F22["2.2 Quản lý sách<br/>và tồn kho"]
    F2 --> F23["2.3 Tra cứu sách"]

    F3 --> F31["3.1 Đặt trước sách"]
    F3 --> F32["3.2 Hủy đặt trước"]
    F3 --> F33["3.3 Điều phối<br/>bản sách giữ"]
    F3 --> F34["3.4 Quản lý hàng chờ<br/>tại quầy"]

    F4 --> F41["4.1 Cho mượn sách"]
    F4 --> F42["4.2 Nhận trả sách"]
    F4 --> F43["4.3 Gia hạn"]
    F4 --> F44["4.4 Nhắc trả<br/>sách quá hạn"]

    F5 --> F51["5.1 Tính phạt"]
    F5 --> F52["5.2 Thanh toán phạt"]
    F5 --> F53["5.3 Miễn phạt"]
    F5 --> F54["5.4 Tra cứu giao dịch,<br/>xuất báo cáo"]

    F6 --> F61["6.1 Quản lý gói"]
    F6 --> F62["6.2 Mua và hủy gói"]
    F6 --> F63["6.3 Gán gói<br/>cho bạn đọc"]

    F7 --> F71["7.1 Viết, sửa, xóa<br/>đánh giá"]
    F7 --> F72["7.2 Bình chọn,<br/>báo cáo đánh giá"]
    F7 --> F73["7.3 Kiểm duyệt<br/>đánh giá"]
    F7 --> F74["7.4 Quản lý danh sách<br/>yêu thích"]

    F8 --> F81["8.1 Xem thống kê"]
    F8 --> F82["8.2 Cấu hình<br/>chính sách"]
```

**Mô tả chức năng**

| Mã | Chức năng | Mô tả | Tác nhân |
|---|---|---|---|
| 1 | Quản lý tài khoản và người dùng | Danh tính, phiên đăng nhập, hồ sơ và quyền của mọi người dùng | Tất cả |
| 1.1 | Đăng ký, đăng nhập, đăng xuất | Tạo tài khoản (tự nhận gói FREE); đăng nhập cấp access token 15 phút và refresh token 7 ngày (cookie HttpOnly, xoay vòng); đăng xuất thu hồi token | Khách, Bạn đọc, Thủ thư, QTV |
| 1.2 | Quản lý hồ sơ cá nhân | Sửa họ tên, điện thoại, địa chỉ, ảnh đại diện; đổi mật khẩu; bật/tắt loại thông báo | Bạn đọc |
| 1.3 | Quản lý người dùng | Tìm và lọc người dùng (vai trò, trạng thái); xem gói, sách đang mượn, nợ phạt, lịch sử; đổi vai trò; khóa/mở khóa (khóa thì hủy các đặt trước đang mở) | QTV |
| 2 | Quản lý danh mục sách | Thông tin sách, thể loại và số bản có trong kho | QTV, Khách |
| 2.1 | Quản lý thể loại | Cây thể loại nhiều cấp: thêm, sửa (tên, mô tả, biểu tượng, màu, bật/tắt), kéo-thả đổi cha (chặn tạo vòng), xóa khi không còn con và sách | QTV |
| 2.2 | Quản lý sách và tồn kho | Thêm, sửa, ẩn/hiện sách; chỉnh tổng số bản (không thấp hơn số đang dùng); xem lịch sử tồn kho; xuất CSV | QTV |
| 2.3 | Tra cứu sách | Tìm theo tên, tác giả, ISBN; lọc thể loại, tình trạng, điểm, năm; xem chi tiết và đánh giá | Khách, Bạn đọc |
| 3 | Quản lý đặt trước | Giữ chỗ cho bạn đọc khi sách hết, đảm bảo hàng chờ công bằng | Bạn đọc, Thủ thư |
| 3.1 | Đặt trước sách | Kiểm tra quyền mượn và hạn mức; còn sách thì giữ ngay (READY), hết sách thì xếp hàng (WAITING) | Bạn đọc |
| 3.2 | Hủy đặt trước | Bạn đọc tự hủy, thủ thư hủy hộ, hoặc hệ thống hủy khi tài khoản bị khóa; bản đang giữ được giải phóng | Bạn đọc, Thủ thư |
| 3.3 | Điều phối bản sách giữ | Mỗi bản sách được giải phóng (trả về, thêm kho, hủy, hết hạn giữ) đi tới người đứng đầu hàng chờ trước, không có ai thì về kệ | Hệ thống, Đồng hồ |
| 3.4 | Quản lý hàng chờ tại quầy | Xem hàng chờ theo sách, đổi thứ tự (lên/xuống), nhắc nhận sách (tối đa 1 lần/24 giờ) | Thủ thư |
| 4 | Quản lý mượn trả | Giao sách, nhận sách và các thao tác trên lượt mượn | Thủ thư, Bạn đọc |
| 4.1 | Cho mượn sách | Kiểm tra quyền mượn; giao bản đang giữ (từ phiếu READY) hoặc bản trên kệ; hạn trả = hôm nay + số ngày mượn của gói | Thủ thư |
| 4.2 | Nhận trả sách | Ghi ngày trả và tình trạng (Tốt / Hư hỏng / Mất); trả trễ thì sinh phạt; bản sách chuyển cho người đợi hoặc về kệ; sách mất thì trừ kho | Thủ thư |
| 4.3 | Gia hạn | Cộng thêm số ngày mượn của gói nếu chưa quá hạn, chưa hết lượt gia hạn và không có người đợi | Bạn đọc, Thủ thư |
| 4.4 | Nhắc trả sách quá hạn | Gửi lời nhắc vào chuông thông báo của bạn đọc, tối đa 1 lần/24 giờ | QTV |
| 5 | Quản lý phạt và thanh toán | Tiền phạt trả trễ và các giao dịch tài chính | Bạn đọc, QTV |
| 5.1 | Tính phạt | `min(max(0, số ngày trễ − ân hạn) × mức/ngày, mức tối đa)`; lưu lại mức phạt áp dụng tại thời điểm tạo khoản | Hệ thống |
| 5.2 | Thanh toán phạt | Bạn đọc trả online (thẻ, ví, ngân hàng) qua cổng giả lập; QTV ghi nhận tiền mặt hoặc chuyển khoản tại quầy; được trả một phần | Bạn đọc, QTV, Cổng thanh toán |
| 5.3 | Miễn phạt | QTV miễn phần còn nợ, có ghi lý do | QTV |
| 5.4 | Tra cứu giao dịch, xuất báo cáo | Danh sách giao dịch phạt và gói, lọc theo loại/trạng thái/nguồn/ngày, xem dòng thời gian, xuất CSV; các chỉ số tổng hợp về phạt | QTV |
| 6 | Quản lý gói thành viên | Gói quyết định hạn mức mượn của bạn đọc | Bạn đọc, QTV |
| 6.1 | Quản lý gói | Thêm, sửa (giá kỳ, giá năm, thời hạn, hạn mức), bật/tắt; xóa gói chưa từng được dùng | QTV |
| 6.2 | Mua và hủy gói | Mua theo kỳ hoặc theo năm qua cổng giả lập; mua lại cùng gói thì cộng dồn thời hạn; hủy thì về gói FREE | Bạn đọc, Cổng thanh toán |
| 6.3 | Gán gói cho bạn đọc | QTV gán trực tiếp một gói; xem danh sách đăng ký gói | QTV |
| 7 | Quản lý đánh giá và yêu thích | Nội dung do bạn đọc tạo ra | Bạn đọc, QTV |
| 7.1 | Viết, sửa, xóa đánh giá | Chỉ khi đã mượn và trả cuốn sách đó; mỗi người một đánh giá cho mỗi sách; điểm trung bình của sách được tính lại | Bạn đọc |
| 7.2 | Bình chọn, báo cáo đánh giá | Đánh dấu "hữu ích"; báo cáo đánh giá vi phạm kèm lý do (mỗi người một lần) | Bạn đọc |
| 7.3 | Kiểm duyệt đánh giá | Xem đánh giá bị báo cáo, ẩn/hiện lại, "đã xem xét", xóa; đánh giá bị ẩn không tính vào điểm | QTV |
| 7.4 | Quản lý danh sách yêu thích | Thêm/bỏ sách yêu thích; bật "báo khi có sách" | Bạn đọc |
| 8 | Thống kê và cấu hình | Theo dõi và điều chỉnh hoạt động thư viện | QTV |
| 8.1 | Xem thống kê | KPI, xu hướng mượn, sách mượn nhiều, thể loại, phạt, gói mới, lượt quá hạn, giao dịch gần đây | QTV |
| 8.2 | Cấu hình chính sách | Số ngày giữ sách, mức phạt mỗi ngày, số ngày ân hạn, mức phạt tối đa, ngưỡng chặn mượn | QTV |

---

## 3. Sơ đồ luồng dữ liệu (DFD)

### 3.1 Ký hiệu và danh mục

**Ký hiệu trong các sơ đồ Mermaid**

| Thành phần | Hình vẽ | Ví dụ |
|---|---|---|
| Tác nhân ngoài | Hình chữ nhật | `Thủ thư` |
| Tiến trình | Hình tròn, có số hiệu | `4.1 Cho mượn sách` |
| Kho dữ liệu | Hình trụ, có mã `D` | `D10 Lượt mượn` |
| Luồng dữ liệu | Mũi tên có tên. Mũi tên hai chiều = vừa đọc vừa ghi cùng một luồng | `Lượt mượn` |

**Danh mục kho dữ liệu và bảng ERD tương ứng**

| Kho | Tên | Bảng trong ERD |
|---|---|---|
| D1 | Người dùng | `users` |
| D2 | Phiên đăng nhập | `refresh_tokens` |
| D3 | Thể loại | `genres`, `book_genres` |
| D4 | Sách | `books` |
| D5 | Lịch sử tồn kho | `book_inventory_events` |
| D6 | Gói thành viên | `subscription_plans` |
| D7 | Đăng ký gói | `subscriptions` |
| D8 | Chính sách | `library_policy` |
| D9 | Đặt trước | `reservations` |
| D10 | Lượt mượn | `loans` |
| D11 | Phạt | `fines` |
| D12 | Giao dịch phạt | `fine_payments`, `fine_payment_items` |
| D13 | Giao dịch mua gói | `subscription_payments` |
| D14 | Đánh giá | `reviews`, `review_votes`, `review_reports` |
| D15 | Yêu thích | `wishlist_items` |

Cả 19 bảng của ERD đều thuộc đúng một kho dữ liệu.

### 3.2 DFD mức ngữ cảnh

Toàn hệ thống là một tiến trình duy nhất (số `0`). Mỗi mũi tên gom các luồng cùng chiều giữa một tác nhân và hệ thống; tên từng luồng được liệt kê trên nhãn mũi tên.

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    QTV["Quản trị viên"]
    CTT["Cổng thanh toán<br/>(giả lập)"]
    P0(("0<br/>HỆ THỐNG<br/>QUẢN LÝ<br/>THƯ VIỆN"))

    BD -->|"Thông tin đăng ký, đăng nhập, hồ sơ<br/>Tiêu chí tra cứu<br/>Yêu cầu đặt / hủy đặt trước<br/>Yêu cầu gia hạn<br/>Yêu cầu trả phạt<br/>Yêu cầu mua / hủy gói<br/>Đánh giá, bình chọn, báo cáo, yêu thích"| P0
    P0 -->|"Phiên đăng nhập, hồ sơ<br/>Kết quả tra cứu<br/>Trạng thái đặt trước, thông báo sẵn sàng, lời nhắc nhận<br/>Hạn trả mới, lời nhắc trả<br/>Biên lai thanh toán phạt<br/>Gói đang dùng, biên lai mua gói<br/>Danh sách đánh giá, yêu thích"| BD

    TT -->|"Thông tin đăng nhập<br/>Thao tác hàng chờ<br/>Yêu cầu cho mượn, nhận trả, gia hạn"| P0
    P0 -->|"Phiên đăng nhập<br/>Hàng chờ theo sách<br/>Phiếu mượn, phạt tạm tính"| TT

    QTV -->|"Thông tin đăng nhập<br/>Vai trò, trạng thái tài khoản<br/>Thông tin sách, thể loại, tồn kho<br/>Lệnh nhắc trả<br/>Khoản thu tại quầy, quyết định miễn phạt<br/>Thông tin gói, gán gói<br/>Quyết định kiểm duyệt<br/>Chính sách thư viện"| P0
    P0 -->|"Phiên đăng nhập<br/>Danh sách người dùng<br/>Danh sách giao dịch, file CSV<br/>Đánh giá cần kiểm duyệt<br/>Báo cáo thống kê"| QTV

    P0 -->|"Yêu cầu thanh toán"| CTT
    CTT -->|"Kết quả thanh toán"| P0
```

### 3.3 DFD mức 0

Mức 0 phân rã tiến trình `0` thành 8 tiến trình, mỗi tiến trình tương ứng một chức năng cấp 1 của BFD. Vì có 4 tác nhân, 8 tiến trình và 15 kho dữ liệu, **mức 0 được vẽ thành hai hình của cùng một sơ đồ**:
- **Hình 3a**: tiến trình với tác nhân ngoài, và luồng giữa các tiến trình.
- **Hình 3b**: tiến trình với kho dữ liệu.

**Hình 3a – Mức 0: tiến trình, tác nhân ngoài và luồng giữa các tiến trình**

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    QTV["Quản trị viên"]
    CTT["Cổng thanh toán<br/>(giả lập)"]

    P1(("1.0<br/>Quản lý tài khoản<br/>và người dùng"))
    P2(("2.0<br/>Quản lý<br/>danh mục sách"))
    P3(("3.0<br/>Quản lý<br/>đặt trước"))
    P4(("4.0<br/>Quản lý<br/>mượn trả"))
    P5(("5.0<br/>Quản lý phạt<br/>và thanh toán"))
    P6(("6.0<br/>Quản lý<br/>gói thành viên"))
    P7(("7.0<br/>Quản lý đánh giá<br/>và yêu thích"))
    P8(("8.0<br/>Thống kê<br/>và cấu hình"))

    BD -->|"Thông tin đăng ký, đăng nhập, hồ sơ"| P1
    P1 -->|"Phiên đăng nhập, hồ sơ"| BD
    BD -->|"Tiêu chí tra cứu"| P2
    P2 -->|"Kết quả tra cứu"| BD
    BD -->|"Yêu cầu đặt / hủy đặt trước"| P3
    P3 -->|"Trạng thái đặt trước, thông báo sẵn sàng, lời nhắc nhận"| BD
    BD -->|"Yêu cầu gia hạn"| P4
    P4 -->|"Hạn trả mới, lời nhắc trả"| BD
    BD -->|"Yêu cầu trả phạt"| P5
    P5 -->|"Biên lai thanh toán phạt"| BD
    BD -->|"Yêu cầu mua / hủy gói"| P6
    P6 -->|"Gói đang dùng, biên lai mua gói"| BD
    BD -->|"Đánh giá, bình chọn, báo cáo, yêu thích"| P7
    P7 -->|"Danh sách đánh giá, yêu thích"| BD

    TT -->|"Thông tin đăng nhập"| P1
    P1 -->|"Phiên đăng nhập"| TT
    TT -->|"Thao tác hàng chờ"| P3
    P3 -->|"Hàng chờ theo sách"| TT
    TT -->|"Yêu cầu cho mượn, nhận trả, gia hạn"| P4
    P4 -->|"Phiếu mượn, phạt tạm tính"| TT

    QTV -->|"Thông tin đăng nhập; vai trò, trạng thái tài khoản"| P1
    P1 -->|"Phiên đăng nhập; danh sách người dùng"| QTV
    QTV -->|"Thông tin sách, thể loại, tồn kho"| P2
    QTV -->|"Lệnh nhắc trả"| P4
    QTV -->|"Khoản thu tại quầy, quyết định miễn phạt"| P5
    P5 -->|"Danh sách giao dịch, file CSV"| QTV
    QTV -->|"Thông tin gói, gán gói"| P6
    QTV -->|"Quyết định kiểm duyệt"| P7
    P7 -->|"Đánh giá cần kiểm duyệt"| QTV
    QTV -->|"Chính sách thư viện"| P8
    P8 -->|"Báo cáo thống kê"| QTV

    P5 -->|"Yêu cầu thanh toán"| CTT
    CTT -->|"Kết quả thanh toán"| P5
    P6 -->|"Yêu cầu thanh toán"| CTT
    CTT -->|"Kết quả thanh toán"| P6

    P1 -->|"Lệnh hủy đặt trước khi khóa"| P3
    P2 -->|"Bản sách mới thêm"| P3
    P4 -->|"Bản sách được trả về"| P3
    P4 -->|"Lượt mượn trả trễ"| P5
```

**Hình 3b – Mức 0: tiến trình và kho dữ liệu**

```mermaid
flowchart LR
    P1(("1.0<br/>Quản lý tài khoản<br/>và người dùng"))
    P2(("2.0<br/>Quản lý<br/>danh mục sách"))
    P3(("3.0<br/>Quản lý<br/>đặt trước"))
    P4(("4.0<br/>Quản lý<br/>mượn trả"))
    P5(("5.0<br/>Quản lý phạt<br/>và thanh toán"))
    P6(("6.0<br/>Quản lý<br/>gói thành viên"))
    P7(("7.0<br/>Quản lý đánh giá<br/>và yêu thích"))
    P8(("8.0<br/>Thống kê<br/>và cấu hình"))

    D1[("D1 Người dùng")]
    D2[("D2 Phiên đăng nhập")]
    D3[("D3 Thể loại")]
    D4[("D4 Sách")]
    D5[("D5 Lịch sử tồn kho")]
    D6[("D6 Gói thành viên")]
    D7[("D7 Đăng ký gói")]
    D8[("D8 Chính sách")]
    D9[("D9 Đặt trước")]
    D10[("D10 Lượt mượn")]
    D11[("D11 Phạt")]
    D12[("D12 Giao dịch phạt")]
    D13[("D13 Giao dịch mua gói")]
    D14[("D14 Đánh giá")]
    D15[("D15 Yêu thích")]

    P1 <-->|"Thông tin tài khoản"| D1
    P1 <-->|"Phiên đăng nhập"| D2
    P1 -->|"Gói FREE mặc định"| D7
    D7 -->|"Gói đang dùng"| P1
    D10 -->|"Số sách đang mượn"| P1
    D11 -->|"Nợ phạt"| P1

    P2 <-->|"Cây thể loại, thể loại của sách"| D3
    P2 <-->|"Thông tin sách, số bản"| D4
    P2 -->|"Thay đổi tồn kho"| D5

    P3 <-->|"Phiếu đặt trước"| D9
    P3 <-->|"Số bản khả dụng / đang giữ"| D4
    D1 -->|"Thông tin bạn đọc"| P3
    D6 -->|"Hạn mức gói"| P3
    D7 -->|"Gói đang dùng"| P3
    D8 -->|"Số ngày giữ sách"| P3
    D10 -->|"Lượt mượn quá hạn"| P3
    D11 -->|"Tổng nợ phạt"| P3

    P4 <-->|"Lượt mượn"| D10
    P4 <-->|"Số bản khả dụng / đang giữ"| D4
    P4 <-->|"Phiếu đặt trước"| D9
    D1 -->|"Trạng thái tài khoản"| P4
    D6 -->|"Hạn mức gói"| P4
    D7 -->|"Gói đang dùng"| P4
    D11 -->|"Tổng nợ phạt"| P4
    P4 -->|"Sự kiện mất sách"| D5

    D8 -->|"Quy tắc phạt"| P5
    P5 <-->|"Khoản phạt"| D11
    P5 <-->|"Giao dịch phạt"| D12
    D13 -->|"Giao dịch mua gói"| P5
    D1 -->|"Thông tin bạn đọc"| P5

    P6 <-->|"Gói thành viên"| D6
    P6 <-->|"Đăng ký gói"| D7
    P6 -->|"Giao dịch mua gói"| D13

    P7 <-->|"Đánh giá, bình chọn, báo cáo"| D14
    P7 <-->|"Danh sách yêu thích"| D15
    D10 -->|"Lượt mượn đã trả"| P7
    P7 -->|"Điểm trung bình"| D4

    P8 <-->|"Chính sách"| D8
    D4 -->|"Số liệu sách"| P8
    D10 -->|"Số liệu mượn trả"| P8
    D11 -->|"Số liệu phạt"| P8
    D12 -->|"Doanh thu phạt"| P8
    D13 -->|"Doanh thu gói"| P8
```

Mức 1 được vẽ cho **ba tiến trình nghiệp vụ chính**: 3.0 (đặt trước), 4.0 (mượn trả) và 5.0 (phạt và thanh toán). Ở mức 1, các tiến trình khác của mức 0 xuất hiện như nguồn hoặc đích của luồng (vẽ hình chữ nhật nét đứt).

### 3.4 DFD mức 1 – Tiến trình 3.0 Quản lý đặt trước

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    X1["1.0 Quản lý tài khoản"]
    X2["2.0 Quản lý danh mục sách"]
    X4["4.0 Quản lý mượn trả"]

    P31(("3.1<br/>Đặt trước sách"))
    P32(("3.2<br/>Hủy đặt trước"))
    P33(("3.3<br/>Điều phối<br/>bản sách giữ"))
    P34(("3.4<br/>Quản lý hàng chờ<br/>tại quầy"))

    D1[("D1 Người dùng")]
    D4[("D4 Sách")]
    D6[("D6 Gói thành viên")]
    D7[("D7 Đăng ký gói")]
    D8[("D8 Chính sách")]
    D9[("D9 Đặt trước")]
    D10[("D10 Lượt mượn")]
    D11[("D11 Phạt")]

    BD -->|"Yêu cầu đặt trước"| P31
    P31 -->|"Trạng thái đặt trước"| BD
    BD -->|"Yêu cầu hủy đặt trước"| P32
    P32 -->|"Trạng thái đặt trước"| BD
    P33 -->|"Thông báo sẵn sàng"| BD
    P34 -->|"Lời nhắc nhận"| BD

    TT -->|"Thao tác hàng chờ"| P34
    P34 -->|"Hàng chờ theo sách"| TT
    P34 -->|"Lệnh hủy đặt trước"| P32

    X1 -->|"Lệnh hủy đặt trước khi khóa"| P32
    X2 -->|"Bản sách mới thêm"| P33
    X4 -->|"Bản sách được trả về"| P33
    P32 -->|"Bản sách được giải phóng"| P33

    D7 -->|"Gói đang dùng"| P31
    D6 -->|"Hạn mức gói"| P31
    D10 -->|"Lượt mượn quá hạn"| P31
    D11 -->|"Tổng nợ phạt"| P31
    D8 -->|"Số ngày giữ sách"| P31
    P31 <-->|"Phiếu đặt trước"| D9
    P31 <-->|"Số bản khả dụng / đang giữ"| D4

    P32 <-->|"Phiếu đặt trước"| D9

    D8 -->|"Số ngày giữ sách"| P33
    P33 <-->|"Phiếu đặt trước"| D9
    P33 <-->|"Số bản khả dụng / đang giữ"| D4

    D1 -->|"Thông tin bạn đọc"| P34
    P34 <-->|"Phiếu đặt trước"| D9

    classDef other stroke-dasharray: 5 5
    class X1,X2,X4 other
```

| Tiến trình | Xử lý |
|---|---|
| 3.1 Đặt trước sách | Khóa dòng người dùng rồi dòng sách. Kiểm tra: chưa có phiếu mở cho sách này, không đang mượn sách này, không có lượt quá hạn, nợ phạt ≤ ngưỡng, số phiếu mở < hạn mức gói. Không ai đợi và còn bản trên kệ → giữ một bản, phiếu `READY` (giữ trong *Số ngày giữ sách*); ngược lại → phiếu `WAITING`, đứng cuối hàng (`queue_rank` lớn nhất + 1) |
| 3.2 Hủy đặt trước | Phiếu `WAITING`/`READY` → `CANCELLED`. Phiếu đang `READY` thì phát luồng *Bản sách được giải phóng* sang 3.3 |
| 3.3 Điều phối bản sách giữ | Nhận bản sách từ 3.2, 2.0 (tăng kho), 4.0 (trả sách), và khi phiếu `READY` hết hạn (do đồng hồ hệ thống kích hoạt). Có người `WAITING` → người có `queue_rank` nhỏ nhất thành `READY`, kèm *Thông báo sẵn sàng*; không có ai → bản sách về kệ |
| 3.4 Quản lý hàng chờ tại quầy | Hiển thị hàng chờ theo sách; đổi chỗ hai người `WAITING` liền kề; nhắc nhận sách cho phiếu `READY` (tối đa 1 lần/24 giờ); chuyển lệnh hủy sang 3.2 |

### 3.5 DFD mức 1 – Tiến trình 4.0 Quản lý mượn trả

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    TT["Thủ thư"]
    QTV["Quản trị viên"]
    X3["3.0 Quản lý đặt trước"]
    X5["5.0 Quản lý phạt và thanh toán"]

    P41(("4.1<br/>Cho mượn sách"))
    P42(("4.2<br/>Nhận trả sách"))
    P43(("4.3<br/>Gia hạn"))
    P44(("4.4<br/>Nhắc trả<br/>sách quá hạn"))

    D1[("D1 Người dùng")]
    D4[("D4 Sách")]
    D5[("D5 Lịch sử tồn kho")]
    D6[("D6 Gói thành viên")]
    D7[("D7 Đăng ký gói")]
    D9[("D9 Đặt trước")]
    D10[("D10 Lượt mượn")]
    D11[("D11 Phạt")]

    TT -->|"Yêu cầu cho mượn"| P41
    P41 -->|"Phiếu mượn"| TT
    TT -->|"Yêu cầu nhận trả"| P42
    P42 -->|"Phạt tạm tính"| TT
    TT -->|"Yêu cầu gia hạn"| P43
    BD -->|"Yêu cầu gia hạn"| P43
    P43 -->|"Hạn trả mới"| BD
    QTV -->|"Lệnh nhắc trả"| P44
    P44 -->|"Lời nhắc trả"| BD

    D1 -->|"Trạng thái tài khoản"| P41
    D7 -->|"Gói đang dùng"| P41
    D6 -->|"Hạn mức gói"| P41
    D11 -->|"Tổng nợ phạt"| P41
    P41 <-->|"Phiếu đặt trước"| D9
    P41 <-->|"Số bản khả dụng / đang giữ"| D4
    P41 <-->|"Lượt mượn"| D10

    P42 <-->|"Lượt mượn"| D10
    P42 <-->|"Số bản khả dụng / đang giữ"| D4
    P42 -->|"Sự kiện mất sách"| D5
    P42 -->|"Bản sách được trả về"| X3
    P42 -->|"Lượt mượn trả trễ"| X5

    P43 <-->|"Lượt mượn"| D10
    D7 -->|"Gói đang dùng"| P43
    D6 -->|"Hạn mức gói"| P43
    D9 -->|"Phiếu đặt trước"| P43

    P44 <-->|"Lượt mượn"| D10

    classDef other stroke-dasharray: 5 5
    class X3,X5 other
```

| Tiến trình | Xử lý |
|---|---|
| 4.1 Cho mượn sách | Kiểm tra tài khoản không bị khóa, chưa mượn cuốn này, không quá hạn, nợ ≤ ngưỡng, số lượt đang mượn < hạn mức gói. Bạn đọc có phiếu `READY` cho sách này → giao bản đang giữ, phiếu `FULFILLED`; không có → lấy một bản trên kệ. Hạn trả = hôm nay + `loan_period_days` |
| 4.2 Nhận trả sách | Ngày trả là hôm nay. Ghi tình trạng `GOOD`/`DAMAGED`/`LOST`. Trả trễ → phát *Lượt mượn trả trễ* sang 5.0. `LOST` → tổng số bản giảm 1 và ghi *Sự kiện mất sách*; các trường hợp còn lại → phát *Bản sách được trả về* sang 3.0 |
| 4.3 Gia hạn | Chỉ khi lượt mượn còn `ACTIVE`, chưa quá hạn, `renew_count` < `max_renewals` và không có phiếu `WAITING` cho sách đó. Hạn mới = hạn cũ + `loan_period_days` |
| 4.4 Nhắc trả sách quá hạn | Chỉ áp dụng cho lượt quá hạn, tối đa 1 lần/24 giờ; ghi `last_reminded_at`, bạn đọc thấy lời nhắc trong chuông thông báo |

### 3.6 DFD mức 1 – Tiến trình 5.0 Quản lý phạt và thanh toán

```mermaid
flowchart LR
    BD["Bạn đọc / Khách"]
    QTV["Quản trị viên"]
    CTT["Cổng thanh toán<br/>(giả lập)"]
    X4["4.0 Quản lý mượn trả"]

    P51(("5.1<br/>Tính phạt"))
    P52(("5.2<br/>Thanh toán phạt"))
    P53(("5.3<br/>Miễn phạt"))
    P54(("5.4<br/>Tra cứu giao dịch,<br/>xuất báo cáo"))

    D1[("D1 Người dùng")]
    D8[("D8 Chính sách")]
    D11[("D11 Phạt")]
    D12[("D12 Giao dịch phạt")]
    D13[("D13 Giao dịch mua gói")]

    X4 -->|"Lượt mượn trả trễ"| P51
    D8 -->|"Quy tắc phạt"| P51
    P51 -->|"Khoản phạt"| D11

    BD -->|"Yêu cầu trả phạt"| P52
    P52 -->|"Biên lai thanh toán phạt"| BD
    QTV -->|"Khoản thu tại quầy"| P52
    P52 -->|"Yêu cầu thanh toán"| CTT
    CTT -->|"Kết quả thanh toán"| P52
    P52 <-->|"Khoản phạt"| D11
    P52 -->|"Giao dịch phạt"| D12

    QTV -->|"Quyết định miễn phạt"| P53
    P53 <-->|"Khoản phạt"| D11

    D11 -->|"Khoản phạt"| P54
    D12 -->|"Giao dịch phạt"| P54
    D13 -->|"Giao dịch mua gói"| P54
    D1 -->|"Thông tin bạn đọc"| P54
    P54 -->|"Danh sách giao dịch, file CSV"| QTV

    classDef other stroke-dasharray: 5 5
    class X4 other
```

| Tiến trình | Xử lý |
|---|---|
| 5.1 Tính phạt | `số tiền = min(max(0, số ngày trễ − fine_grace_days) × fine_per_day_minor, fine_cap_minor)`. Chỉ tạo khoản khi số tiền > 0; lưu `rate_per_day_minor` tại thời điểm tạo để sau này đổi chính sách không ảnh hưởng khoản cũ |
| 5.2 Thanh toán phạt | **Online:** gửi *Yêu cầu thanh toán* tới cổng giả lập. Thành công → chia số tiền vào các khoản **cũ nhất trước**, khoản trả đủ thành `PAID`. Thất bại → vẫn lưu giao dịch `FAILED`, không đổi khoản nào. **Tại quầy:** QTV ghi nhận tiền mặt hoặc chuyển khoản cho một khoản, không qua cổng, lưu người ghi nhận và ghi chú |
| 5.3 Miễn phạt | Chỉ khoản `UNPAID`; phần đã trả giữ nguyên, phần còn nợ được miễn → `WAIVED`, có lý do |
| 5.4 Tra cứu giao dịch, xuất báo cáo | Gộp giao dịch phạt và giao dịch mua gói; lọc, xem dòng thời gian, xuất CSV; tổng hợp đang nợ, đã thu trong tháng, đã miễn |

### 3.7 Kiểm tra cân bằng giữa các mức

**Ngữ cảnh ↔ Mức 0**: mọi luồng giữa tác nhân và hệ thống ở mức ngữ cảnh đều xuất hiện ở mức 0 với cùng tên. Không có luồng nào thêm vào hoặc mất đi.

| Tác nhân | Luồng ở mức ngữ cảnh | Tiến trình nhận/phát ở mức 0 |
|---|---|---|
| Bạn đọc / Khách | Thông tin đăng ký, đăng nhập, hồ sơ ↔ Phiên đăng nhập, hồ sơ | 1.0 |
| | Tiêu chí tra cứu ↔ Kết quả tra cứu | 2.0 |
| | Yêu cầu đặt / hủy đặt trước ↔ Trạng thái đặt trước, thông báo sẵn sàng, lời nhắc nhận | 3.0 |
| | Yêu cầu gia hạn ↔ Hạn trả mới, lời nhắc trả | 4.0 |
| | Yêu cầu trả phạt ↔ Biên lai thanh toán phạt | 5.0 |
| | Yêu cầu mua / hủy gói ↔ Gói đang dùng, biên lai mua gói | 6.0 |
| | Đánh giá, bình chọn, báo cáo, yêu thích ↔ Danh sách đánh giá, yêu thích | 7.0 |
| Thủ thư | Thông tin đăng nhập ↔ Phiên đăng nhập | 1.0 |
| | Thao tác hàng chờ ↔ Hàng chờ theo sách | 3.0 |
| | Yêu cầu cho mượn, nhận trả, gia hạn ↔ Phiếu mượn, phạt tạm tính | 4.0 |
| Quản trị viên | Thông tin đăng nhập; Vai trò, trạng thái tài khoản ↔ Phiên đăng nhập; Danh sách người dùng | 1.0 |
| | Thông tin sách, thể loại, tồn kho | 2.0 |
| | Lệnh nhắc trả | 4.0 |
| | Khoản thu tại quầy, quyết định miễn phạt ↔ Danh sách giao dịch, file CSV | 5.0 |
| | Thông tin gói, gán gói | 6.0 |
| | Quyết định kiểm duyệt ↔ Đánh giá cần kiểm duyệt | 7.0 |
| | Chính sách thư viện ↔ Báo cáo thống kê | 8.0 |
| Cổng thanh toán | Yêu cầu thanh toán ↔ Kết quả thanh toán | 5.0 và 6.0 (một luồng ở mức ngữ cảnh tách thành hai luồng cùng tên ở mức 0) |

**Mức 0 ↔ Mức 1**: mọi luồng vào/ra của tiến trình cha ở mức 0 đều có mặt ở sơ đồ con. Một số luồng gộp được tách thành các luồng thành phần:

| Tiến trình cha | Luồng ở mức 0 | Thành phần ở mức 1 |
|---|---|---|
| 3.0 | Yêu cầu đặt / hủy đặt trước (Bạn đọc →) | Yêu cầu đặt trước → 3.1; Yêu cầu hủy đặt trước → 3.2 |
| | Trạng thái đặt trước, thông báo sẵn sàng, lời nhắc nhận (→ Bạn đọc) | Trạng thái đặt trước ← 3.1, 3.2; Thông báo sẵn sàng ← 3.3; Lời nhắc nhận ← 3.4 |
| | Thao tác hàng chờ / Hàng chờ theo sách (Thủ thư) | Giữ nguyên, qua 3.4 |
| | Lệnh hủy đặt trước khi khóa (từ 1.0) | → 3.2 |
| | Bản sách mới thêm (từ 2.0), Bản sách được trả về (từ 4.0) | → 3.3 |
| | Kho D1, D4, D6, D7, D8, D9, D10, D11 | Đủ cả 8 kho, cùng tên luồng |
| 4.0 | Yêu cầu cho mượn, nhận trả, gia hạn (Thủ thư →) | Yêu cầu cho mượn → 4.1; Yêu cầu nhận trả → 4.2; Yêu cầu gia hạn → 4.3 |
| | Phiếu mượn, phạt tạm tính (→ Thủ thư) | Phiếu mượn ← 4.1; Phạt tạm tính ← 4.2 |
| | Yêu cầu gia hạn (Bạn đọc →) / Hạn trả mới, lời nhắc trả (→ Bạn đọc) | → 4.3 / Hạn trả mới ← 4.3; Lời nhắc trả ← 4.4 |
| | Lệnh nhắc trả (QTV →) | → 4.4 |
| | Bản sách được trả về (→ 3.0), Lượt mượn trả trễ (→ 5.0) | ← 4.2 |
| | Kho D1, D4, D5, D6, D7, D9, D10, D11 | Đủ cả 8 kho, cùng tên luồng |
| 5.0 | Yêu cầu trả phạt / Biên lai thanh toán phạt (Bạn đọc) | Qua 5.2 |
| | Khoản thu tại quầy, quyết định miễn phạt (QTV →) | Khoản thu tại quầy → 5.2; Quyết định miễn phạt → 5.3 |
| | Danh sách giao dịch, file CSV (→ QTV) | ← 5.4 |
| | Yêu cầu thanh toán / Kết quả thanh toán (Cổng) | Qua 5.2 |
| | Lượt mượn trả trễ (từ 4.0) | → 5.1 |
| | Kho D1, D8, D11, D12, D13 | Đủ cả 5 kho, cùng tên luồng |

**BFD ↔ DFD**: 8 chức năng cấp 1 của BFD là 8 tiến trình mức 0. Các chức năng cấp 2 của nhóm 3, 4, 5 là các tiến trình mức 1 cùng số hiệu (3.1–3.4, 4.1–4.4, 5.1–5.4).

---

## 4. Sơ đồ thực thể – liên kết (ERD)

### 4.1 Sơ đồ

Ký hiệu bản số của Mermaid: `||` đúng một, `o|` không hoặc một, `}o` không hoặc nhiều, `}|` một hoặc nhiều. Khóa: `PK` khóa chính, `FK` khóa ngoại, `UK` duy nhất.

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash "NULL nếu chỉ đăng nhập Google"
        varchar full_name
        varchar phone
        varchar address
        varchar avatar_file
        boolean notify_due_reminders
        boolean notify_reservation_ready
        enum role "MEMBER | LIBRARIAN | ADMIN"
        varchar google_sub UK
        boolean enabled
        datetime created_at
        datetime updated_at
    }
    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK "SHA-256"
        datetime expires_at
        boolean persistent
        datetime revoked_at
        datetime created_at
    }
    GENRES {
        bigint id PK
        varchar name
        bigint parent_id FK "NULL = thể loại gốc"
        varchar description
        varchar icon
        varchar color
        boolean active
        datetime created_at
        datetime updated_at
    }
    BOOKS {
        bigint id PK
        char isbn UK
        varchar title
        varchar author
        varchar publisher
        int published_year
        varchar language
        varchar description
        varchar cover_url
        int total_copies
        int available_copies
        int on_hold_copies
        decimal avg_rating
        int review_count
        int loan_count
        boolean active
        datetime created_at
        datetime updated_at
    }
    BOOK_GENRES {
        bigint book_id PK, FK
        bigint genre_id PK, FK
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
    SUBSCRIPTION_PLANS {
        bigint id PK
        varchar code UK
        varchar name
        varchar description
        bigint price_minor
        bigint yearly_price_minor "NULL = tự tính"
        int duration_days "NULL = không hết hạn"
        int max_active_loans
        int loan_period_days
        int max_renewals
        int max_active_reservations
        boolean is_default
        boolean active
        datetime created_at
        datetime updated_at
    }
    SUBSCRIPTIONS {
        bigint id PK
        bigint user_id FK
        bigint plan_id FK
        enum status "ACTIVE | EXPIRED | CANCELLED"
        datetime starts_at
        datetime ends_at
        bigint assigned_by FK
        datetime created_at
        datetime updated_at
    }
    SUBSCRIPTION_PAYMENTS {
        bigint id PK
        bigint user_id FK
        bigint plan_id FK
        varchar code UK
        enum billing "PERIOD | YEAR"
        int periods
        enum method
        bigint amount_minor
        enum status "SUCCEEDED | FAILED"
        char card_last4
        datetime created_at
    }
    LIBRARY_POLICY {
        tinyint id PK "luôn = 1"
        int hold_period_days
        bigint fine_per_day_minor
        int fine_grace_days
        bigint fine_cap_minor
        bigint borrow_block_threshold_minor
        datetime updated_at
        bigint updated_by FK
    }
    RESERVATIONS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        enum status "WAITING | READY | FULFILLED | CANCELLED | EXPIRED"
        bigint queue_rank
        datetime queued_at
        datetime ready_at
        datetime hold_expires_at
        datetime closed_at
        datetime last_reminded_at
        bigint version
    }
    LOANS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        bigint reservation_id FK, UK
        bigint issued_by FK
        bigint returned_to FK
        datetime borrowed_at
        date due_date
        datetime returned_at
        int renew_count
        enum status "ACTIVE | RETURNED"
        enum return_condition "GOOD | DAMAGED | LOST"
        datetime last_reminded_at
        bigint version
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
        enum method "CARD | EWALLET | BANK | CASH | TRANSFER"
        bigint amount_minor
        enum status "SUCCEEDED | FAILED"
        char card_last4
        bigint recorded_by FK "NULL = bạn đọc tự trả online"
        varchar note
        datetime created_at
    }
    FINE_PAYMENT_ITEMS {
        bigint payment_id PK, FK
        bigint fine_id PK, FK
        bigint amount_minor
    }
    REVIEWS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        tinyint rating "1..5"
        varchar comment
        int helpful_count
        boolean hidden
        datetime hidden_at
        bigint hidden_by FK
        varchar hide_reason
        datetime created_at
        datetime updated_at
    }
    REVIEW_VOTES {
        bigint review_id PK, FK
        bigint user_id PK, FK
        datetime created_at
    }
    REVIEW_REPORTS {
        bigint review_id PK, FK
        bigint user_id PK, FK
        varchar reason
        datetime created_at
    }
    WISHLIST_ITEMS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        boolean notify_when_available
        datetime created_at
    }

    USERS ||--o{ REFRESH_TOKENS : "có"
    GENRES |o--o{ GENRES : "là cha của"
    BOOKS ||--o{ BOOK_GENRES : "thuộc"
    GENRES ||--o{ BOOK_GENRES : "chứa"
    BOOKS ||--o{ BOOK_INVENTORY_EVENTS : "có lịch sử"
    USERS |o--o{ BOOK_INVENTORY_EVENTS : "thay đổi"
    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : "được đăng ký"
    USERS ||--o{ SUBSCRIPTIONS : "đăng ký"
    USERS |o--o{ SUBSCRIPTIONS : "gán"
    USERS ||--o{ SUBSCRIPTION_PAYMENTS : "thanh toán"
    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTION_PAYMENTS : "được mua"
    USERS |o--o{ LIBRARY_POLICY : "cập nhật"
    USERS ||--o{ RESERVATIONS : "đặt"
    BOOKS ||--o{ RESERVATIONS : "được đặt"
    USERS ||--o{ LOANS : "mượn"
    BOOKS ||--o{ LOANS : "được mượn"
    USERS ||--o{ LOANS : "giao sách"
    USERS |o--o{ LOANS : "nhận trả"
    RESERVATIONS |o--o| LOANS : "chuyển thành"
    LOANS ||--o| FINES : "phát sinh"
    USERS ||--o{ FINES : "chịu"
    USERS |o--o{ FINES : "miễn"
    USERS ||--o{ FINE_PAYMENTS : "trả"
    USERS |o--o{ FINE_PAYMENTS : "ghi nhận"
    FINE_PAYMENTS ||--|{ FINE_PAYMENT_ITEMS : "chia thành"
    FINES ||--o{ FINE_PAYMENT_ITEMS : "được trả bởi"
    USERS ||--o{ REVIEWS : "viết"
    BOOKS ||--o{ REVIEWS : "được đánh giá"
    USERS |o--o{ REVIEWS : "ẩn"
    REVIEWS ||--o{ REVIEW_VOTES : "nhận bình chọn"
    USERS ||--o{ REVIEW_VOTES : "bình chọn"
    REVIEWS ||--o{ REVIEW_REPORTS : "bị báo cáo"
    USERS ||--o{ REVIEW_REPORTS : "báo cáo"
    USERS ||--o{ WISHLIST_ITEMS : "yêu thích"
    BOOKS ||--o{ WISHLIST_ITEMS : "được yêu thích"
```

Mermaid chỉ vẽ được quan hệ n-n thông qua thực thể kết hợp (ví dụ `BOOK_GENRES`), nên mỗi quan hệ n-n hiện ra thành hai quan hệ 1-n. Bảng ở mục 4.2 ghi rõ bản số **gốc** của từng quan hệ.

### 4.2 Giải thích các mối quan hệ

| # | Quan hệ | Bản số | Giải thích |
|---|---|---|---|
| R1 | USERS – REFRESH_TOKENS | 1 – n | Một người dùng có nhiều phiên đăng nhập (nhiều thiết bị, mỗi lần xoay vòng tạo token mới); mỗi token thuộc đúng một người. Xóa người dùng thì xóa token |
| R2 | GENRES – GENRES (cha – con) | 1 – n (tự tham chiếu) | Một thể loại có nhiều thể loại con; mỗi thể loại có không hoặc một cha. Tên không trùng giữa các anh em; không xóa được thể loại còn con |
| R3 | BOOKS – GENRES | **n – n** | Một sách thuộc nhiều thể loại, một thể loại chứa nhiều sách; tách bảng trung gian `book_genres`. Xóa sách thì xóa liên kết; không xóa được thể loại còn sách |
| R4 | BOOKS – BOOK_INVENTORY_EVENTS | 1 – n | Mỗi lần tạo sách, chỉnh tổng số bản hoặc mất sách khi trả, ghi một sự kiện (từ → thành) |
| R5 | USERS – BOOK_INVENTORY_EVENTS | 0..1 – n | Người thực hiện thay đổi tồn kho (có thể không xác định với dữ liệu cũ) |
| R6 | SUBSCRIPTION_PLANS – SUBSCRIPTIONS | 1 – n | Một gói có nhiều lượt đăng ký; mỗi lượt đăng ký thuộc một gói |
| R7 | USERS – SUBSCRIPTIONS (người đăng ký) | 1 – n | Một người có lịch sử nhiều lượt đăng ký nhưng **tối đa một lượt `ACTIVE`** (ràng buộc duy nhất trên cột sinh `active_user_id`) |
| R8 | USERS – SUBSCRIPTIONS (người gán) | 0..1 – n | Quản trị viên gán gói; `NULL` khi bạn đọc tự mua hoặc nhận gói FREE |
| R9 | USERS – SUBSCRIPTION_PAYMENTS | 1 – n | Mỗi lần mua gói (thành công hoặc thất bại) là một giao dịch của một người |
| R10 | SUBSCRIPTION_PLANS – SUBSCRIPTION_PAYMENTS | 1 – n | Giao dịch ghi rõ gói được mua |
| R11 | USERS – LIBRARY_POLICY | 0..1 – n | Người cập nhật chính sách lần cuối. Bảng chính sách chỉ có đúng một dòng |
| R12 | USERS – RESERVATIONS | 1 – n | Một bạn đọc có nhiều phiếu đặt; mỗi người có **tối đa một phiếu mở** (`WAITING`/`READY`) cho cùng một sách |
| R13 | BOOKS – RESERVATIONS | 1 – n | Một sách có hàng chờ gồm nhiều phiếu, sắp theo `queue_rank` |
| R14 | USERS – LOANS (người mượn) | 1 – n | Một bạn đọc có nhiều lượt mượn |
| R15 | BOOKS – LOANS | 1 – n | Một đầu sách được mượn nhiều lần (nhiều bản, nhiều thời điểm) |
| R16 | USERS – LOANS (người giao / người nhận trả) | 1 – n và 0..1 – n | Thủ thư giao sách (bắt buộc) và thủ thư nhận trả (có khi chưa trả) |
| R17 | RESERVATIONS – LOANS | **1 – 1** (0..1 – 0..1) | Một phiếu `READY` được nhận thành đúng một lượt mượn (`reservation_id` duy nhất); lượt mượn lấy sách trên kệ thì không có phiếu |
| R18 | LOANS – FINES | **1 – 1** (1 – 0..1) | Mỗi lượt mượn trả trễ sinh tối đa một khoản phạt (`loan_id` duy nhất) |
| R19 | USERS – FINES (người chịu / người miễn) | 1 – n và 0..1 – n | Khoản phạt thuộc một bạn đọc; quản trị viên miễn phạt (nếu có) |
| R20 | USERS – FINE_PAYMENTS (người trả / người ghi nhận) | 1 – n và 0..1 – n | Giao dịch thuộc bạn đọc; `recorded_by` là quản trị viên khi thu tại quầy |
| R21 | FINE_PAYMENTS – FINES | **n – n** | Một giao dịch có thể trả nhiều khoản ("Trả tất cả"); một khoản có thể được trả qua nhiều giao dịch (trả nhiều lần). Bảng trung gian `fine_payment_items` lưu số tiền chia cho từng khoản |
| R22 | USERS – BOOKS qua REVIEWS | **n – n** | Một người đánh giá nhiều sách, một sách có nhiều đánh giá; mỗi cặp (người, sách) **tối đa một** đánh giá. Đánh giá có thuộc tính riêng (số sao, nội dung, trạng thái ẩn) nên là một thực thể |
| R23 | USERS – REVIEWS (người ẩn) | 0..1 – n | Quản trị viên đã ẩn đánh giá |
| R24 | USERS – REVIEWS qua REVIEW_VOTES | **n – n** | Bình chọn "hữu ích": một người bình chọn nhiều đánh giá, một đánh giá nhận nhiều bình chọn; mỗi cặp một lần |
| R25 | USERS – REVIEWS qua REVIEW_REPORTS | **n – n** | Báo cáo vi phạm: mỗi cặp (đánh giá, người báo cáo) một lần, kèm lý do |
| R26 | USERS – BOOKS qua WISHLIST_ITEMS | **n – n** | Danh sách yêu thích; mỗi cặp (người, sách) một lần, kèm cờ "báo khi có sách" |

---

## 5. Mô hình quan hệ

### 5.1 Lược đồ quan hệ

Quy ước: <u>gạch chân</u> là khóa chính, `#` đứng trước là khóa ngoại. Một thuộc tính vừa là khóa chính vừa là khóa ngoại thì được gạch chân và có `#`.

**Nhóm tài khoản**

- USERS(<u>id</u>, email, password_hash, full_name, phone, address, avatar_file, notify_due_reminders, notify_reservation_ready, role, google_sub, enabled, created_at, updated_at)
- REFRESH_TOKENS(<u>id</u>, #user_id, token_hash, expires_at, persistent, revoked_at, created_at)

**Nhóm danh mục**

- GENRES(<u>id</u>, name, #parent_id, description, icon, color, active, created_at, updated_at)
- BOOKS(<u>id</u>, isbn, title, author, publisher, published_year, language, description, cover_url, total_copies, available_copies, on_hold_copies, avg_rating, review_count, loan_count, active, created_at, updated_at)
- BOOK_GENRES(<u>#book_id</u>, <u>#genre_id</u>) — *bảng trung gian của R3 (n-n)*
- BOOK_INVENTORY_EVENTS(<u>id</u>, #book_id, #changed_by, from_total, to_total, reason, created_at)

**Nhóm gói thành viên và chính sách**

- SUBSCRIPTION_PLANS(<u>id</u>, code, name, description, price_minor, yearly_price_minor, duration_days, max_active_loans, loan_period_days, max_renewals, max_active_reservations, is_default, active, created_at, updated_at)
- SUBSCRIPTIONS(<u>id</u>, #user_id, #plan_id, status, starts_at, ends_at, #assigned_by, created_at, updated_at)
- SUBSCRIPTION_PAYMENTS(<u>id</u>, #user_id, #plan_id, code, billing, periods, method, amount_minor, status, card_last4, created_at)
- LIBRARY_POLICY(<u>id</u>, hold_period_days, fine_per_day_minor, fine_grace_days, fine_cap_minor, borrow_block_threshold_minor, updated_at, #updated_by)

**Nhóm lưu thông**

- RESERVATIONS(<u>id</u>, #user_id, #book_id, status, queue_rank, queued_at, ready_at, hold_expires_at, closed_at, last_reminded_at, version)
- LOANS(<u>id</u>, #user_id, #book_id, #reservation_id, #issued_by, #returned_to, borrowed_at, due_date, returned_at, renew_count, status, return_condition, last_reminded_at, version)

**Nhóm phạt và thanh toán**

- FINES(<u>id</u>, #loan_id, #user_id, overdue_days, rate_per_day_minor, amount_minor, paid_minor, status, #waived_by, waived_at, waive_reason, created_at, version)
- FINE_PAYMENTS(<u>id</u>, #user_id, code, method, amount_minor, status, card_last4, #recorded_by, note, created_at)
- FINE_PAYMENT_ITEMS(<u>#payment_id</u>, <u>#fine_id</u>, amount_minor) — *bảng trung gian của R21 (n-n)*

**Nhóm cộng đồng**

- REVIEWS(<u>id</u>, #user_id, #book_id, rating, comment, helpful_count, hidden, hidden_at, #hidden_by, hide_reason, created_at, updated_at) — *bảng trung gian của R22 (n-n có thuộc tính), khóa ứng viên (user_id, book_id)*
- REVIEW_VOTES(<u>#review_id</u>, <u>#user_id</u>, created_at) — *bảng trung gian của R24 (n-n)*
- REVIEW_REPORTS(<u>#review_id</u>, <u>#user_id</u>, reason, created_at) — *bảng trung gian của R25 (n-n)*
- WISHLIST_ITEMS(<u>id</u>, #user_id, #book_id, notify_when_available, created_at) — *bảng trung gian của R26 (n-n), khóa ứng viên (user_id, book_id)*

**Các quan hệ 1-1 được thể hiện bằng khóa ngoại duy nhất:**
- R17: `LOANS.reservation_id` có ràng buộc UNIQUE và cho phép NULL.
- R18: `FINES.loan_id` có ràng buộc UNIQUE và NOT NULL.

### 5.2 Chuẩn hóa 3NF

**1NF.** Mọi thuộc tính đều nguyên tố: không có cột chứa danh sách hay nhóm lặp. Các giá trị nhiều phần tử đều được tách thành bảng riêng: thể loại của sách nằm ở `book_genres`, các khoản phạt mà một giao dịch trả nằm ở `fine_payment_items`. Mọi bảng đều có khóa chính.

**2NF.** Các bảng có khóa chính đơn (`id`) mặc nhiên đạt 2NF. Bốn bảng có khóa ghép đều không có phụ thuộc bộ phận:
- `BOOK_GENRES(book_id, genre_id)`: không có thuộc tính không khóa.
- `FINE_PAYMENT_ITEMS(payment_id, fine_id) → amount_minor`: số tiền chia cho một khoản phụ thuộc vào **cả** giao dịch lẫn khoản phạt.
- `REVIEW_VOTES(review_id, user_id) → created_at` và `REVIEW_REPORTS(review_id, user_id) → reason, created_at`: phụ thuộc vào cả cặp (ai, bình chọn/báo cáo đánh giá nào).

**3NF.** Không có thuộc tính không khóa nào phụ thuộc bắc cầu vào khóa qua một thuộc tính không khóa khác. Có vài điểm cần giải thích riêng:

| Điểm cần xét | Kết luận |
|---|---|
| Thông tin người dùng (tên, email) không lặp lại ở `loans`, `fines`, `reviews`… | Chỉ lưu `user_id`; tên được lấy bằng phép kết nối. Tránh lặp `users.full_name → email` trong các bảng khác |
| Thông tin gói (hạn mức) không chép vào `subscriptions` | `subscriptions` chỉ giữ `plan_id`; hạn mức luôn đọc từ `subscription_plans` |
| `fines.rate_per_day_minor`, `fines.amount_minor`, `subscription_payments.amount_minor` | Là **giá trị chụp tại thời điểm** phát sinh, không phải phụ thuộc hàm vào chính sách hay giá gói hiện tại. Chính sách đổi thì khoản cũ không được đổi theo. Vì vậy đây không phải dư thừa |
| `fines.user_id` (cũng suy ra được từ `loans.user_id`) | Trong bảng `FINES`, `loan_id` là **khóa ứng viên** (UNIQUE), nên `loan_id → user_id` là phụ thuộc vào khóa, không vi phạm 3NF. Giữ cột này để lọc "phạt của tôi" và tính tổng nợ theo người không cần kết nối |
| `books.avg_rating`, `books.review_count`, `books.loan_count`, `reviews.helpful_count`, `books.available_copies`, `books.on_hold_copies` | Là các giá trị **tổng hợp từ bảng khác**, được lưu sẵn (khử chuẩn có kiểm soát) để danh mục và sắp xếp không phải đếm lại ở mỗi lần đọc. Trong mỗi bảng chúng vẫn chỉ phụ thuộc vào khóa nên không vi phạm 3NF. Tính nhất quán được giữ như sau: tính lại bằng **một câu UPDATE** ngay trong cùng transaction với thay đổi gốc; số bản chỉ đổi bằng UPDATE có điều kiện và có ràng buộc CHECK |
| Cột sinh tự động `genres.parent_key`, `subscription_plans.default_flag`, `subscriptions.active_user_id`, `reservations.open_key` | Là chi tiết **cài đặt vật lý** (cột `GENERATED … STORED`) để MySQL áp được ràng buộc duy nhất có điều kiện, vì MySQL không có partial unique index. DB tự tính nên các cột này không thể sai lệch. Chúng không thuộc mô hình logic nên không có trong lược đồ ở mục 5.1 |

### 5.3 Mô tả chi tiết từng bảng

Quy ước chung: mọi mốc thời gian là `DATETIME(6)`, lưu theo **UTC**. Tiền là `BIGINT` theo **đồng (VND)**, các cột tiền có hậu tố `_minor`. `id` là `BIGINT AUTO_INCREMENT`.

#### USERS – Người dùng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | Mã người dùng |
| email | VARCHAR(255) | NOT NULL, UNIQUE | Email đăng nhập (chữ thường) |
| password_hash | VARCHAR(100) | NULL | Mật khẩu băm BCrypt; NULL nếu chỉ đăng nhập Google |
| full_name | VARCHAR(150) | NOT NULL | Họ tên |
| phone | VARCHAR(20) | NULL | Số điện thoại dạng `0xxxxxxxxx` hoặc `+84xxxxxxxxx` |
| address | VARCHAR(255) | NULL | Địa chỉ |
| avatar_file | VARCHAR(64) | NULL | Tên file ảnh đại diện |
| notify_due_reminders | BOOLEAN | NOT NULL, mặc định TRUE | Có hiện nhắc hạn trả trong chuông không |
| notify_reservation_ready | BOOLEAN | NOT NULL, mặc định TRUE | Có hiện thông báo sách sẵn sàng không |
| role | ENUM | NOT NULL, mặc định `MEMBER` | `MEMBER`, `LIBRARIAN`, `ADMIN` |
| google_sub | VARCHAR(64) | NULL, UNIQUE | Mã tài khoản Google (dự phòng) |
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
| revoked_at | DATETIME(6) | NULL | Thời điểm thu hồi (đăng xuất, xoay vòng, khóa tài khoản) |
| created_at | DATETIME(6) | NOT NULL | |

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

#### BOOKS – Sách
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| isbn | CHAR(13) | NULL, UNIQUE | Luôn lưu dạng ISBN-13 (ISBN-10 được chuyển đổi), có kiểm tra số cuối |
| title | VARCHAR(255) | NOT NULL | Tên sách |
| author | VARCHAR(255) | NOT NULL | Tác giả |
| publisher | VARCHAR(255) | NULL | Nhà xuất bản |
| published_year | INT | NULL, 1000–2100 | Năm xuất bản |
| language | VARCHAR(50) | NULL | Ngôn ngữ |
| description | VARCHAR(4000) | NULL | Mô tả |
| cover_url | VARCHAR(500) | NULL | Ảnh bìa (http/https hoặc ảnh đã tải lên) |
| total_copies | INT | NOT NULL | Tổng số bản |
| available_copies | INT | NOT NULL, ≥ 0 | Số bản trên kệ |
| on_hold_copies | INT | NOT NULL, ≥ 0, mặc định 0 | Số bản đang giữ cho bạn đọc |
| avg_rating | DECIMAL(3,2) | NOT NULL, mặc định 0 | Điểm trung bình (không tính đánh giá bị ẩn) |
| review_count | INT | NOT NULL, mặc định 0 | Số đánh giá hiển thị |
| loan_count | INT | NOT NULL, mặc định 0 | Số lần được mượn |
| active | BOOLEAN | NOT NULL, mặc định TRUE | FALSE = ẩn (xóa mềm) |
| created_at, updated_at | DATETIME(6) | NOT NULL | |
| | | CHECK `available + on_hold ≤ total` | Số đang cho mượn = `total − available − on_hold` |

#### BOOK_GENRES – Sách thuộc thể loại
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| book_id | BIGINT | PK, FK → BOOKS(id) ON DELETE CASCADE | |
| genre_id | BIGINT | PK, FK → GENRES(id) ON DELETE RESTRICT | Không xóa được thể loại còn sách |

#### BOOK_INVENTORY_EVENTS – Lịch sử tồn kho
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| changed_by | BIGINT | FK → USERS(id), NULL | Người thay đổi |
| from_total, to_total | INT | NOT NULL | Tổng số bản trước / sau |
| reason | ENUM | NOT NULL | `CREATED`, `ADJUSTED`, `LOST` |
| created_at | DATETIME(6) | NOT NULL | |

#### SUBSCRIPTION_PLANS – Gói thành viên
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| code | VARCHAR(30) | NOT NULL, UNIQUE, `[A-Z0-9_]` | Mã gói, không đổi sau khi tạo |
| name | VARCHAR(100) | NOT NULL | Tên gói |
| description | VARCHAR(1000) | NULL | |
| price_minor | BIGINT | NOT NULL, ≥ 0 | Giá mỗi kỳ |
| yearly_price_minor | BIGINT | NULL, ≥ 0, ≤ 12 × giá kỳ | Giá năm; NULL = tự tính (12 kỳ giảm 20%, làm tròn 1.000đ) |
| duration_days | INT | NULL, > 0 | Thời hạn một kỳ; NULL = không hết hạn (chỉ gói mặc định) |
| max_active_loans | INT | NOT NULL, ≥ 0 | Số sách được mượn cùng lúc |
| loan_period_days | INT | NOT NULL, > 0 | Số ngày mỗi lần mượn / gia hạn |
| max_renewals | INT | NOT NULL, ≥ 0 | Số lần gia hạn tối đa |
| max_active_reservations | INT | NOT NULL, ≥ 0 | Số phiếu đặt trước mở tối đa (0 = không cho đặt) |
| is_default | BOOLEAN | NOT NULL, tối đa một dòng TRUE | Gói FREE mặc định |
| active | BOOLEAN | NOT NULL | FALSE = ngừng bán |
| created_at, updated_at | DATETIME(6) | NOT NULL | |

#### SUBSCRIPTIONS – Đăng ký gói
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | Bạn đọc |
| plan_id | BIGINT | FK → SUBSCRIPTION_PLANS(id), NOT NULL | Gói |
| status | ENUM | NOT NULL | `ACTIVE`, `EXPIRED`, `CANCELLED`; mỗi người tối đa một `ACTIVE` |
| starts_at | DATETIME(6) | NOT NULL | Bắt đầu |
| ends_at | DATETIME(6) | NULL | Hết hạn; NULL = không hết hạn |
| assigned_by | BIGINT | FK → USERS(id), NULL | Quản trị viên gán; NULL = tự mua hoặc mặc định |
| created_at, updated_at | DATETIME(6) | NOT NULL | |

#### SUBSCRIPTION_PAYMENTS – Giao dịch mua gói
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| plan_id | BIGINT | FK → SUBSCRIPTION_PLANS(id), NOT NULL | |
| code | VARCHAR(32) | NOT NULL, UNIQUE | Mã giao dịch `SUB-yyyyMMdd-XXXXXX` |
| billing | ENUM | NOT NULL | `PERIOD` (một kỳ) hoặc `YEAR` (12 kỳ) |
| periods | INT | NOT NULL, > 0 | Số kỳ được cộng |
| method | ENUM | NOT NULL | `CARD`, `EWALLET`, `BANK` |
| amount_minor | BIGINT | NOT NULL, ≥ 0 | Số tiền thu (do server tính) |
| status | ENUM | NOT NULL | `SUCCEEDED`, `FAILED` |
| card_last4 | CHAR(4) | NULL | Chỉ 4 số cuối thẻ |
| created_at | DATETIME(6) | NOT NULL | |

#### LIBRARY_POLICY – Chính sách thư viện
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | TINYINT | PK, CHECK id = 1 | Bảng chỉ có một dòng |
| hold_period_days | INT | NOT NULL, 1–30 | Số ngày giữ sách cho bạn đọc |
| fine_per_day_minor | BIGINT | NOT NULL, ≥ 0, mặc định 5.000 | Tiền phạt mỗi ngày trễ |
| fine_grace_days | INT | NOT NULL, ≥ 0, mặc định 0 | Số ngày ân hạn |
| fine_cap_minor | BIGINT | NOT NULL, ≥ 0, mặc định 100.000 | Mức phạt tối đa một lượt |
| borrow_block_threshold_minor | BIGINT | NOT NULL, ≥ 0, mặc định 50.000 | Nợ vượt mức này thì chặn mượn và đặt |
| updated_at | DATETIME(6) | NOT NULL | |
| updated_by | BIGINT | FK → USERS(id), NULL | |

#### RESERVATIONS – Phiếu đặt trước
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| status | ENUM | NOT NULL | `WAITING`, `READY`, `FULFILLED`, `CANCELLED`, `EXPIRED` |
| queue_rank | BIGINT | NOT NULL | Thứ tự trong hàng chờ của sách (nhỏ = gần đầu); thủ thư đổi được |
| queued_at | DATETIME(6) | NOT NULL | Thời điểm đặt (không đổi khi đổi thứ tự) |
| ready_at | DATETIME(6) | NULL | Lúc bắt đầu được giữ sách |
| hold_expires_at | DATETIME(6) | NULL | Hạn đến nhận |
| closed_at | DATETIME(6) | NULL | Lúc kết thúc |
| last_reminded_at | DATETIME(6) | NULL | Lần nhắc nhận gần nhất |
| version | BIGINT | NOT NULL | Khóa lạc quan |
| | | UNIQUE (user_id, book_id) khi `WAITING`/`READY` | Không đặt trùng |

#### LOANS – Lượt mượn
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | Bạn đọc |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| reservation_id | BIGINT | FK → RESERVATIONS(id), NULL, UNIQUE | Phiếu được nhận (quan hệ 1-1) |
| issued_by | BIGINT | FK → USERS(id), NOT NULL | Thủ thư giao sách |
| returned_to | BIGINT | FK → USERS(id), NULL | Thủ thư nhận trả |
| borrowed_at | DATETIME(6) | NOT NULL | |
| due_date | DATE | NOT NULL | Hạn trả (ngày theo giờ thư viện) |
| returned_at | DATETIME(6) | NULL | |
| renew_count | INT | NOT NULL, ≥ 0 | Số lần đã gia hạn |
| status | ENUM | NOT NULL | `ACTIVE`, `RETURNED`. "Quá hạn" được tính ra (`ACTIVE` và `due_date` < hôm nay), không lưu thành trạng thái |
| return_condition | ENUM | NULL | `GOOD`, `DAMAGED`, `LOST` |
| last_reminded_at | DATETIME(6) | NULL | Lần nhắc trả gần nhất |
| version | BIGINT | NOT NULL | Khóa lạc quan (không trả hai lần) |

#### FINES – Khoản phạt
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| loan_id | BIGINT | FK → LOANS(id), NOT NULL, UNIQUE | Quan hệ 1-1 với lượt mượn |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| overdue_days | INT | NOT NULL, > 0 | Số ngày trễ |
| rate_per_day_minor | BIGINT | NOT NULL | Mức phạt/ngày lúc tạo khoản |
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
| method | ENUM | NOT NULL | Online: `CARD`, `EWALLET`, `BANK`; tại quầy: `CASH`, `TRANSFER` |
| amount_minor | BIGINT | NOT NULL, > 0 | |
| status | ENUM | NOT NULL | `SUCCEEDED`, `FAILED` |
| card_last4 | CHAR(4) | NULL | |
| recorded_by | BIGINT | FK → USERS(id), NULL | Quản trị viên ghi nhận tại quầy |
| note | VARCHAR(500) | NULL | Ghi chú tại quầy |
| created_at | DATETIME(6) | NOT NULL | |

#### FINE_PAYMENT_ITEMS – Phân bổ giao dịch vào khoản phạt
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| payment_id | BIGINT | PK, FK → FINE_PAYMENTS(id) ON DELETE CASCADE | |
| fine_id | BIGINT | PK, FK → FINES(id) | |
| amount_minor | BIGINT | NOT NULL, > 0 | Phần tiền dành cho khoản này |

#### REVIEWS – Đánh giá
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL | |
| rating | TINYINT | NOT NULL, 1–5 | Số sao |
| comment | VARCHAR(2000) | NULL | Nội dung |
| helpful_count | INT | NOT NULL, mặc định 0 | Số lượt "hữu ích" |
| hidden | BOOLEAN | NOT NULL, mặc định FALSE | Bị quản trị viên ẩn |
| hidden_at | DATETIME(6) | NULL | |
| hidden_by | BIGINT | FK → USERS(id), NULL | |
| hide_reason | VARCHAR(500) | NULL | Chỉ quản trị viên thấy |
| created_at, updated_at | DATETIME(6) | NOT NULL | |
| | | UNIQUE(user_id, book_id) | Mỗi người một đánh giá cho mỗi sách |

#### REVIEW_VOTES – Bình chọn hữu ích
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| review_id | BIGINT | PK, FK → REVIEWS(id) ON DELETE CASCADE | |
| user_id | BIGINT | PK, FK → USERS(id) ON DELETE CASCADE | |
| created_at | DATETIME(6) | NOT NULL | |

#### REVIEW_REPORTS – Báo cáo đánh giá
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| review_id | BIGINT | PK, FK → REVIEWS(id) ON DELETE CASCADE | |
| user_id | BIGINT | PK, FK → USERS(id) | Người báo cáo |
| reason | VARCHAR(300) | NOT NULL | Lý do |
| created_at | DATETIME(6) | NOT NULL | |

#### WISHLIST_ITEMS – Yêu thích
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | FK → USERS(id), NOT NULL | |
| book_id | BIGINT | FK → BOOKS(id), NOT NULL, ON DELETE CASCADE | |
| notify_when_available | BOOLEAN | NOT NULL, mặc định FALSE | Báo khi sách có bản trên kệ |
| created_at | DATETIME(6) | NOT NULL | |
| | | UNIQUE(user_id, book_id) | |

---

## 6. Sơ đồ Use Case

### 6.1 Danh sách use case

| Mã | Use case | Tác nhân chính | Chức năng BFD |
|---|---|---|---|
| UC01 | Tra cứu sách | Khách | 2.3 |
| UC02 | Đăng ký tài khoản | Khách | 1.1 |
| UC03 | Đăng nhập, đăng xuất | Bạn đọc (và các vai trò kế thừa) | 1.1 |
| UC04 | Cập nhật hồ sơ | Bạn đọc | 1.2 |
| UC05 | Đặt trước sách | Bạn đọc | 3.1 |
| UC06 | Hủy đặt trước | Bạn đọc | 3.2 |
| UC07 | Gia hạn sách | Bạn đọc, Thủ thư | 4.3 |
| UC08 | Thanh toán phạt online | Bạn đọc | 5.2 |
| UC09 | Mua / hủy gói thành viên | Bạn đọc | 6.2 |
| UC10 | Viết, sửa, xóa đánh giá | Bạn đọc | 7.1 |
| UC11 | Bình chọn, báo cáo đánh giá | Bạn đọc | 7.2 |
| UC12 | Quản lý danh sách yêu thích | Bạn đọc | 7.4 |
| UC13 | Cho mượn sách | Thủ thư | 4.1 |
| UC14 | Nhận trả sách | Thủ thư | 4.2 |
| UC15 | Quản lý hàng chờ đặt trước | Thủ thư | 3.4, 3.2 |
| UC16 | Quản lý sách và tồn kho | Quản trị viên | 2.2 |
| UC17 | Quản lý thể loại | Quản trị viên | 2.1 |
| UC18 | Quản lý người dùng | Quản trị viên | 1.3 |
| UC19 | Quản lý gói và gán gói | Quản trị viên | 6.1, 6.3 |
| UC20 | Thu tiền phạt tại quầy | Quản trị viên | 5.2 |
| UC21 | Miễn phạt | Quản trị viên | 5.3 |
| UC22 | Kiểm duyệt đánh giá | Quản trị viên | 7.3 |
| UC23 | Tra cứu giao dịch, xuất CSV | Quản trị viên | 5.4 |
| UC24 | Nhắc trả sách quá hạn | Quản trị viên | 4.4 |
| UC25 | Xem thống kê | Quản trị viên | 8.1 |
| UC26 | Cấu hình chính sách | Quản trị viên | 8.2 |
| UC27 | Kiểm tra quyền mượn | (được include) | 3.1, 4.1 |
| UC28 | Tính phạt trả trễ | (được include) | 5.1 |
| UC29 | Chuyển bản sách cho người đợi | (được include) | 3.3 |
| UC30 | Thanh toán qua cổng giả lập | Cổng thanh toán | 5.2, 6.2 |
| UC31 | Ghi nhận mất sách | (extend) | 4.2 |
| UC32 | In biên lai | (extend) | 5.2 |
| UC33 | Giao sách đang giữ | (extend) | 4.1 |

Mỗi chức năng cấp 2 trong BFD đều có ít nhất một use case. Ngoại lệ là 3.3 (điều phối bản sách giữ) và 5.1 (tính phạt): đây là xử lý nội bộ nên chỉ xuất hiện dưới dạng use case được include (UC29, UC28).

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
    CTT["Cổng thanh toán<br/>(giả lập)"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC01(["UC01 Tra cứu sách"])
        UC02(["UC02 Đăng ký tài khoản"])
        UC03(["UC03 Đăng nhập, đăng xuất"])
        UC04(["UC04 Cập nhật hồ sơ"])
        UC05(["UC05 Đặt trước sách"])
        UC06(["UC06 Hủy đặt trước"])
        UC07(["UC07 Gia hạn sách"])
        UC08(["UC08 Thanh toán phạt online"])
        UC09(["UC09 Mua / hủy gói"])
        UC10(["UC10 Viết, sửa, xóa đánh giá"])
        UC11(["UC11 Bình chọn, báo cáo đánh giá"])
        UC12(["UC12 Quản lý yêu thích"])
        UC27(["UC27 Kiểm tra quyền mượn"])
        UC29(["UC29 Chuyển bản sách cho người đợi"])
        UC30(["UC30 Thanh toán qua cổng giả lập"])
        UC32(["UC32 In biên lai"])
    end

    KH --- UC01
    KH --- UC02
    BD --- UC03
    BD --- UC04
    BD --- UC05
    BD --- UC06
    BD --- UC07
    BD --- UC08
    BD --- UC09
    BD --- UC10
    BD --- UC11
    BD --- UC12

    UC05 -.->|«include»| UC27
    UC06 -.->|«include»| UC29
    UC08 -.->|«include»| UC30
    UC09 -.->|«include»| UC30
    UC32 -.->|«extend»| UC08
    UC30 --- CTT
```

**Hình 6c – Thủ thư**

```mermaid
flowchart LR
    TT["Thủ thư"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC13(["UC13 Cho mượn sách"])
        UC14(["UC14 Nhận trả sách"])
        UC07(["UC07 Gia hạn sách"])
        UC15(["UC15 Quản lý hàng chờ"])
        UC27(["UC27 Kiểm tra quyền mượn"])
        UC28(["UC28 Tính phạt trả trễ"])
        UC29(["UC29 Chuyển bản sách cho người đợi"])
        UC31(["UC31 Ghi nhận mất sách"])
        UC33(["UC33 Giao sách đang giữ"])
    end

    TT --- UC13
    TT --- UC14
    TT --- UC07
    TT --- UC15

    UC13 -.->|«include»| UC27
    UC33 -.->|«extend»| UC13
    UC14 -.->|«include»| UC28
    UC14 -.->|«include»| UC29
    UC31 -.->|«extend»| UC14
    UC15 -.->|«include»| UC29
```

**Hình 6d – Quản trị viên**

```mermaid
flowchart LR
    QTV["Quản trị viên"]

    subgraph SYS["Hệ thống quản lý thư viện"]
        UC16(["UC16 Quản lý sách và tồn kho"])
        UC17(["UC17 Quản lý thể loại"])
        UC18(["UC18 Quản lý người dùng"])
        UC19(["UC19 Quản lý gói, gán gói"])
        UC20(["UC20 Thu tiền phạt tại quầy"])
        UC21(["UC21 Miễn phạt"])
        UC22(["UC22 Kiểm duyệt đánh giá"])
        UC23(["UC23 Tra cứu giao dịch, xuất CSV"])
        UC24(["UC24 Nhắc trả sách quá hạn"])
        UC25(["UC25 Xem thống kê"])
        UC26(["UC26 Cấu hình chính sách"])
        UC29(["UC29 Chuyển bản sách cho người đợi"])
    end

    QTV --- UC16
    QTV --- UC17
    QTV --- UC18
    QTV --- UC19
    QTV --- UC20
    QTV --- UC21
    QTV --- UC22
    QTV --- UC23
    QTV --- UC24
    QTV --- UC25
    QTV --- UC26

    UC16 -.->|«include»| UC29
    UC18 -.->|«include»| UC29
```

Giải thích các quan hệ include và extend:
- **UC05, UC13 «include» UC27**: đặt trước và cho mượn đều phải kiểm tra quyền mượn (tài khoản không bị khóa, không quá hạn, nợ ≤ ngưỡng, còn hạn mức).
- **UC06, UC14, UC15, UC16, UC18 «include» UC29**: hủy phiếu đang giữ, trả sách, thủ thư hủy hộ, tăng tồn kho, khóa tài khoản đều giải phóng bản sách, nên luôn chuyển bản đó cho người đứng đầu hàng chờ.
- **UC14 «include» UC28**: mỗi lần nhận trả đều xét trả trễ để tính phạt.
- **UC08, UC09 «include» UC30**: thanh toán online đều đi qua cổng giả lập.
- **UC31 «extend» UC14**: chỉ xảy ra khi thủ thư chọn tình trạng "Mất".
- **UC32 «extend» UC08**: in biên lai là tùy chọn sau khi thanh toán thành công.
- **UC33 «extend» UC13**: chỉ xảy ra khi bạn đọc có phiếu `READY` cho cuốn sách được giao.

### 6.3 Đặc tả use case

#### UC05 – Đặt trước sách

| Mục | Nội dung |
|---|---|
| Tên | Đặt trước sách |
| Mã | UC05 (chức năng 3.1, tiến trình DFD 3.1) |
| Tác nhân | Bạn đọc |
| Mô tả | Bạn đọc giữ chỗ một cuốn sách để nhận tại quầy. Nếu sách còn trên kệ và không ai đợi thì được giữ ngay; ngược lại thì xếp vào hàng chờ |
| Tiền điều kiện | Đã đăng nhập; tài khoản không bị khóa; sách đang hiển thị trong danh mục |
| Luồng chính | 1. Bạn đọc mở trang chi tiết sách và bấm **Đặt trước**.<br/>2. Hệ thống khóa dòng người dùng rồi dòng sách (thứ tự khóa cố định để tránh deadlock).<br/>3. Hệ thống thực hiện **UC27 Kiểm tra quyền mượn**: chưa có phiếu mở cho sách này; không đang mượn sách này; không có lượt quá hạn; nợ phạt ≤ ngưỡng; số phiếu mở < `max_active_reservations` của gói.<br/>4. Không có ai `WAITING` và còn bản trên kệ: hệ thống giữ một bản (`available_copies − 1`, `on_hold_copies + 1`), tạo phiếu `READY` với `hold_expires_at` = bây giờ + `hold_period_days`.<br/>5. Hệ thống hiển thị "Sách đang được giữ cho bạn đến …". |
| Luồng thay thế | **4a.** Hết bản trên kệ hoặc đã có người đợi: hệ thống tạo phiếu `WAITING` đứng cuối hàng (`queue_rank` = lớn nhất + 1) và hiển thị vị trí "#n trong hàng chờ". Khi có bản sách được trả về, **UC29** chuyển phiếu thành `READY` và gửi thông báo. |
| Ngoại lệ | **3a.** Đã có phiếu mở → "Bạn đã đặt cuốn sách này rồi".<br/>**3b.** Đang mượn cuốn này → báo lỗi.<br/>**3c.** Có sách quá hạn → yêu cầu trả trước.<br/>**3d.** Nợ phạt vượt ngưỡng → yêu cầu trả bớt phạt.<br/>**3e.** Đủ hạn mức đặt trước của gói → gợi ý nâng cấp gói.<br/>**2a.** Sách đã bị ẩn → "Sách không còn cho mượn". |
| Hậu điều kiện | Có đúng một phiếu mở (`WAITING` hoặc `READY`) của bạn đọc cho sách này. Nếu `READY`: số bản đang giữ tăng 1 và tồn kho vẫn thỏa CHECK `available + on_hold ≤ total` |

#### UC14 – Nhận trả sách

| Mục | Nội dung |
|---|---|
| Tên | Nhận trả sách |
| Mã | UC14 (chức năng 4.2, tiến trình DFD 4.2) |
| Tác nhân | Thủ thư (Quản trị viên kế thừa) |
| Mô tả | Thủ thư nhận lại sách bạn đọc trả tại quầy, ghi tình trạng sách; hệ thống tính phạt nếu trễ và điều phối bản sách |
| Tiền điều kiện | Thủ thư đã đăng nhập; lượt mượn đang ở trạng thái `ACTIVE` |
| Luồng chính | 1. Thủ thư mở **Mượn / Trả**, tìm lượt mượn và bấm **Nhận trả**.<br/>2. Hệ thống hiển thị ngày trả (hôm nay, không sửa được), hạn trả và **phạt tạm tính**.<br/>3. Thủ thư chọn tình trạng **Tốt** hoặc **Hư hỏng** rồi xác nhận.<br/>4. Hệ thống khóa dòng sách, đọc lại lượt mượn, chuyển sang `RETURNED`, ghi `returned_at`, `returned_to`, `return_condition`.<br/>5. Hệ thống thực hiện **UC28 Tính phạt trả trễ**: nếu số tiền > 0 thì tạo khoản phạt `UNPAID` trong cùng transaction.<br/>6. Hệ thống thực hiện **UC29**: có người `WAITING` thì người đứng đầu chuyển sang `READY` và bản sách chuyển sang đang giữ; không có ai thì `available_copies + 1`.<br/>7. Hệ thống báo "Đã nhận trả" và cập nhật danh sách. |
| Luồng thay thế | **3a. Sách bị mất (UC31):** thủ thư chọn **Mất**; ở bước 6, hệ thống giảm `total_copies` đi 1, ghi sự kiện kho `LOST` và **không** chuyển bản sách cho ai. Phạt trễ hạn (nếu có) vẫn được tính.<br/>**5a.** Trả đúng hạn hoặc còn trong số ngày ân hạn: không tạo khoản phạt. |
| Ngoại lệ | **4a.** Lượt mượn đã được trả (ví dụ hai quầy cùng bấm) → `409 LOAN_ALREADY_RETURNED`; chỉ một lần trả thành công nhờ khóa dòng và `version`.<br/>**4b.** Lượt mượn không tồn tại → 404. |
| Hậu điều kiện | Lượt mượn `RETURNED`; có khoản phạt nếu trả trễ; tồn kho và hàng chờ đã cập nhật; bạn đọc được giữ sách (nếu có) thấy thông báo "sẵn sàng" |

#### UC08 – Thanh toán phạt online

| Mục | Nội dung |
|---|---|
| Tên | Thanh toán phạt online |
| Mã | UC08 (chức năng 5.2, tiến trình DFD 5.2) |
| Tác nhân | Bạn đọc (chính); Cổng thanh toán giả lập (phụ) |
| Mô tả | Bạn đọc trả toàn bộ hoặc một phần tiền phạt bằng thẻ, ví điện tử hoặc chuyển khoản ngân hàng qua cổng giả lập |
| Tiền điều kiện | Đã đăng nhập; có ít nhất một khoản phạt `UNPAID` còn nợ |
| Luồng chính | 1. Bạn đọc mở **Phạt của tôi**, chọn một khoản hoặc **Trả tất cả**.<br/>2. Hệ thống điền sẵn tổng còn nợ của các khoản đã chọn; bạn đọc giữ nguyên hoặc nhập số nhỏ hơn.<br/>3. Bạn đọc chọn phương thức (Thẻ / Ví / Ngân hàng). Với thẻ, trình duyệt kiểm tra định dạng và **chỉ gửi 4 số cuối** lên server.<br/>4. Hệ thống khóa dòng người dùng (bấm hai lần không bị trừ tiền hai lần) và kiểm tra số tiền nằm trong khoảng [min(1.000đ, tổng nợ); tổng nợ].<br/>5. Hệ thống thực hiện **UC30**: gửi yêu cầu tới cổng giả lập và nhận kết quả **chấp nhận**.<br/>6. Hệ thống lưu giao dịch `SUCCEEDED` với mã `TXN-…`, chia tiền vào các khoản **cũ nhất trước** (`fine_payment_items`); khoản nào trả đủ thì chuyển sang `PAID`.<br/>7. Hệ thống hiển thị biên lai. |
| Luồng thay thế | **2a. Trả một phần:** khoản chưa trả đủ vẫn `UNPAID`, hiển thị "Trả một phần".<br/>**5a. Bị từ chối** (thẻ có 4 số cuối `0002`): hệ thống vẫn lưu giao dịch `FAILED`, **không** đổi khoản phạt nào, báo thất bại và cho thử lại.<br/>**7a. In biên lai (UC32):** bạn đọc bấm In / Lưu PDF. |
| Ngoại lệ | **4a.** Số tiền ngoài khoảng cho phép → `400 PAYMENT_AMOUNT_INVALID`, kèm khoảng hợp lệ.<br/>**4b.** Các khoản đã chọn không còn nợ (vừa được miễn hoặc trả ở nơi khác) → `409 NOTHING_TO_PAY`.<br/>**4c.** Gửi phương thức tại quầy (`CASH`/`TRANSFER`) → 400, vì chỉ quản trị viên mới ghi nhận được.<br/>**6a.** Quản trị viên miễn đúng khoản đó cùng lúc → xung đột phiên bản, trả `409`, không ghi đè. |
| Hậu điều kiện | Giao dịch được lưu (thành công hoặc thất bại). Nếu thành công: `paid_minor` của các khoản tăng; tổng nợ giảm, nên bạn đọc có thể hết bị chặn mượn |

---

## 7. Phụ lục

### A. Công nghệ và quyết định kỹ thuật

| Chủ đề | Quyết định |
|---|---|
| Backend | Java 17, Spring Boot 4.0.9, Spring Security, Spring Data JPA, Bean Validation, Maven |
| CSDL | MySQL 8.4 trong Docker; schema do Flyway quản lý (V1 → V23), Hibernate `ddl-auto=validate`; mức cô lập `READ COMMITTED`; giờ lưu UTC |
| Frontend | React 19 + Vite, Redux Toolkit, React Router, Axios, MUI, Tailwind CSS, lucide-react, motion, recharts |
| Xác thực | Access token JWT (HS256, 15 phút) giữ trong bộ nhớ trình duyệt; refresh token ngẫu nhiên (7 ngày, DB lưu SHA-256) trong cookie HttpOnly, xoay vòng và phát hiện dùng lại; jjwt + `JwtAuthenticationFilter` |
| Vai trò | `ADMIN > LIBRARIAN > MEMBER` (RoleHierarchy); phân quyền theo URL: `/api/me/**`, `/api/desk/**`, `/api/admin/**` |
| Admin đầu tiên | Tạo lúc khởi động từ `ADMIN_EMAIL`/`ADMIN_PASSWORD` nếu DB chưa có admin |
| Tồn kho | Đếm số bản theo đầu sách, không quản lý từng bản / mã vạch |
| Thanh toán | Cổng giả lập (`MockGateway`): không có tiền thật, chỉ có Thành công/Thất bại; thu tại quầy ghi nhận thủ công |
| Ngôn ngữ | Giao diện và thông báo lỗi tiếng Việt; mã nguồn và comment tiếng Anh |
| Response API | Mọi JSON bọc trong `ApiResponse<T>`: `{success, data}` khi thành công; `{success: false, code, message, errors[]}` khi lỗi (`code` = enum `ErrorCode`, `errors[]` cho lỗi kiểm tra dữ liệu). File CSV và ảnh trả thẳng |
| Cấu trúc backend | Phân lớp trong `com.library`: `controller → service (interface) → service/impl → repository → entity`; DTO ở `dto/request`, `dto/response`; Entity → DTO bằng ModelMapper; `config`, `security`, `enums`, `exception`, `util`. Profile `dev` (mặc định) / `prod` |
| Kiểm thử | Không có test tự động trong repo (đồ án môn học); kiểm tra bằng compile, script gọi API trên MySQL tạm và thử tay |

### B. Vòng đời trạng thái

**Phiếu đặt trước (RESERVATIONS)**

```mermaid
stateDiagram-v2
    direction LR
    [*] --> READY: còn sách và không ai đợi
    [*] --> WAITING: hết sách hoặc có người đợi
    WAITING --> READY: có bản sách, đứng đầu hàng
    WAITING --> CANCELLED: bạn đọc hoặc thủ thư hủy, tài khoản bị khóa
    READY --> FULFILLED: thủ thư giao sách
    READY --> CANCELLED: hủy, bản sách chuyển cho người sau
    READY --> EXPIRED: quá hold_expires_at
    FULFILLED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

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

**Đăng ký gói (SUBSCRIPTIONS)**

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE: đăng ký tài khoản, mua hoặc được gán
    ACTIVE --> ACTIVE: mua lại cùng gói, cộng dồn thời hạn
    ACTIVE --> EXPIRED: quá ends_at, chuyển khi được đọc
    ACTIVE --> CANCELLED: đổi sang gói khác hoặc hủy về FREE
    EXPIRED --> [*]
    CANCELLED --> [*]
```

**Đánh giá (REVIEWS)** – trạng thái suy ra từ cột `hidden` và việc có báo cáo hay không

```mermaid
stateDiagram-v2
    direction LR
    [*] --> HienThi: viết đánh giá
    HienThi --> BiBaoCao: bạn đọc báo cáo
    BiBaoCao --> HienThi: quản trị viên đánh dấu đã xem xét
    HienThi --> DaAn: quản trị viên ẩn
    BiBaoCao --> DaAn: quản trị viên ẩn
    DaAn --> HienThi: hiện lại, xóa các báo cáo
    HienThi --> [*]: xóa
    DaAn --> [*]: xóa
```

(`HienThi` = đang hiển thị, `BiBaoCao` = bị báo cáo, `DaAn` = đã ẩn.)

"Quá hạn" của lượt mượn **không phải trạng thái lưu trong DB**: lượt mượn quá hạn khi `status = ACTIVE` và `due_date` < hôm nay (theo giờ thư viện), nên giá trị này không bao giờ bị cũ. "Bị báo cáo" của đánh giá cũng được suy ra từ việc có dòng trong `review_reports`.

### C. Quy tắc nghiệp vụ và cách đảm bảo

| Quy tắc | Cách đảm bảo |
|---|---|
| Không giữ/giao vượt số bản | `UPDATE books SET available_copies = available_copies − 1 … WHERE id = ? AND available_copies > 0`; 0 dòng bị đổi = hết sách. CHECK `available + on_hold ≤ total` là chốt chặn cuối |
| Không chen hàng chờ | **Bất biến:** có người `WAITING` thì `available_copies = 0`. Mọi bản sách được giải phóng đều qua `ReservationService` (`passReturnedCopyOn`, `passHeldCopyOn`, sự kiện `ShelfCopiesAdded`) tới người có `queue_rank` nhỏ nhất trước |
| Thứ tự khóa | Mọi thay đổi hàng chờ/tồn kho của một sách khóa dòng `books` trước rồi mới đọc phiếu; khi cần khóa cả người dùng thì luôn theo thứ tự `users` → `books` (không deadlock) |
| Mức cô lập | `READ COMMITTED`. Với `REPEATABLE READ` mặc định, transaction đọc snapshot tạo trước lúc chờ khóa, nên "khóa rồi đọc" sẽ đọc dữ liệu cũ |
| Không đặt trùng | Ràng buộc duy nhất trên cột sinh `open_key` (người, sách) khi phiếu đang mở |
| Quyền mượn | `BorrowingRules`: không có lượt quá hạn, nợ ≤ `borrow_block_threshold_minor`, chưa mượn cuốn này, còn hạn mức gói; tài khoản không bị khóa. Kiểm tra khi đặt trước và khi giao sách |
| Trả đúng một lần | Khóa dòng sách + `@Version` trên `loans`; lần sau trả `409 LOAN_ALREADY_RETURNED` |
| Gia hạn | Lượt `ACTIVE`, chưa quá hạn, `renew_count < max_renewals`, không ai `WAITING` sách đó. Hạn mới = hạn cũ + `loan_period_days` |
| Phạt | `min(max(0, ngày trễ − ân hạn) × mức/ngày, mức tối đa)`, tạo cùng transaction với việc trả. Khi chưa trả chỉ hiển thị số tạm tính, dùng chung công thức (`FineCalculator`) |
| Thanh toán phạt | Khóa dòng `users`; online: trả vào khoản cũ nhất trước, giao dịch thất bại vẫn lưu; tại quầy: chỉ `CASH`/`TRANSFER`, chỉ quản trị viên; bạn đọc không gửi được phương thức tại quầy |
| Đánh giá | Phải có lượt mượn `RETURNED` cho sách đó; duy nhất (người, sách); `avg_rating`, `review_count` được tính lại bằng một câu UPDATE và **bỏ qua đánh giá bị ẩn**; sửa nội dung không làm đánh giá tự hiện lại |
| Bình chọn / báo cáo | `INSERT IGNORE` vào `review_votes` / `review_reports`, nên bấm lặp không làm lệch số; không bình chọn hay báo cáo đánh giá của chính mình |
| Thể loại | Đổi cha: khóa bảng rồi duyệt tổ tiên, gặp chính mình thì báo `GENRE_CYCLE`; xóa khi còn con → `GENRE_HAS_CHILDREN`, còn sách → `GENRE_IN_USE` |
| Gói thành viên | Tối đa một `ACTIVE` (UNIQUE `active_user_id`); mua lại cùng gói thì cộng dồn; hết hạn được xử lý **khi đọc** (lazy) rồi chuyển về FREE; giá năm ≤ 12 × giá kỳ; chỉ xóa gói chưa từng được dùng |
| Khóa tài khoản | Không tự khóa chính mình; thu hồi mọi refresh token; hủy đặt trước đang mở (bản đang giữ chuyển cho người sau) |
| Giảm tổng số bản | Tổng mới ≥ số đang mượn + `on_hold`; phần chênh lệch chỉ trừ vào `available` |
| Danh tính | Luôn lấy từ JWT. Ở `/api/desk/**`, `userId` trong body là bạn đọc được phục vụ; người thao tác lấy từ token và ghi vào `issued_by` / `returned_to` |

### D. Danh sách API

```
AUTH (công khai)
POST /api/auth/register {fullName, email, password, phone?}
POST /api/auth/login {email, password, rememberMe?}      POST /api/auth/refresh      POST /api/auth/logout
POST /api/auth/change-password {currentPassword, newPassword}   (cần đăng nhập)

CÔNG KHAI
GET /api/books?q&genreId&author&availability&minRating&yearFrom&yearTo&page&size&sort
GET /api/books/{id}   /api/books/popular   /api/books/authors?q   /api/books/year-range
GET /api/books/{id}/reviews?sort   /api/books/{id}/reviews/summary   (bỏ qua đánh giá bị ẩn)
GET /api/genres/tree   (bỏ qua thể loại tắt)            GET /api/plans
GET /api/avatars/{file}   GET /api/covers/{file}

BẠN ĐỌC (/api/me/**)
GET|PUT /api/me   PUT /api/me/notifications   POST /api/me/avatar   GET /api/me/stats   GET /api/me/payments
GET /api/me/loans?status   POST /api/me/loans/{id}/renew
GET|POST /api/me/reservations   POST /api/me/reservations/{id}/cancel
GET /api/me/fines   POST|GET /api/me/fines/payments   GET /api/me/fines/payments/{code}
GET|POST|DELETE /api/me/subscription   {planId, billing: PERIOD|YEAR, method: CARD|EWALLET|BANK, cardLast4}
GET|DELETE /api/me/wishlist   PUT|DELETE /api/me/wishlist/{bookId}   PUT /api/me/wishlist/{bookId}/notify
POST /api/books/{bookId}/reviews   GET /api/me/reviews/book/{bookId}   PUT|DELETE /api/me/reviews/{id}
PUT|DELETE /api/me/reviews/{id}/helpful   POST /api/me/reviews/{id}/report {reason}
GET /api/policy/hold-period

THỦ THƯ (/api/desk/**)
GET  /api/desk/members?q   GET /api/desk/members/{id}   (gói, sách đang mượn, phiếu mở, phạt)
GET  /api/desk/holds
GET  /api/desk/loans?tab=ALL|ACTIVE|OVERDUE|RETURNED&userId&q&from&to&page&size&sort
POST /api/desk/loans {userId, bookId}
POST /api/desk/loans/{id}/return {condition?: GOOD|DAMAGED|LOST}   POST /api/desk/loans/{id}/renew
GET  /api/desk/reservations?status=OPEN|ALL|WAITING|READY|FULFILLED|CANCELLED|EXPIRED&q&page
POST /api/desk/reservations/{id}/move?direction=UP|DOWN   /cancel   /remind

QUẢN TRỊ VIÊN (/api/admin/**)
GET|POST /api/admin/books   GET|PUT|DELETE /api/admin/books/{id}   POST /api/admin/books/{id}/restore
PATCH /api/admin/books/{id}/inventory {totalCopies}   GET /api/admin/books/{id}/activity
GET /api/admin/books/export.csv (≤ 5.000 dòng)   POST /api/admin/books/cover (multipart)
GET /api/admin/genres/tree   POST /api/admin/genres   PUT|DELETE /api/admin/genres/{id}
GET /api/admin/users?q&role&status   PATCH /api/admin/users/{id}/role   PATCH /api/admin/users/{id}/status {enabled}
GET /api/admin/users/{id}/payments   GET|PUT /api/admin/users/{userId}/subscription {planId}
GET|POST /api/admin/plans   PUT|DELETE /api/admin/plans/{id}   GET /api/admin/subscriptions?status&planId&q
GET /api/admin/fines?status&userId   GET /api/admin/fines/summary   GET /api/admin/fines/{id}
POST /api/admin/fines/{id}/payments {amountMinor, method: CASH|TRANSFER, note}   POST /api/admin/fines/{id}/waive {reason}
GET /api/admin/payments?type&status&source&from&to&q&page&size   GET /api/admin/payments/{code}
GET /api/admin/payments/export.csv (≤ 10.000 dòng)
GET /api/admin/reviews?status=PUBLISHED|HIDDEN|REPORTED&rating&q   GET /api/admin/reviews/{id}
POST /api/admin/reviews/{id}/hide {reason?}   /unhide   /dismiss-reports   DELETE /api/admin/reviews/{id}
POST /api/admin/loans/{id}/remind
GET|PUT /api/admin/policy
GET /api/admin/analytics/summary | kpis | loans-trend | top-books | genres | fines
GET /api/admin/analytics/new-subscriptions | overdue-loans | recent-payments
```
