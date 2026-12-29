# Hệ thống quản lý thư viện

Web quản lý thư viện: bạn đọc tra cứu sách online, thủ thư cho mượn và nhận trả tại quầy, admin quản lý danh mục và phạt.

- Backend: Java 17, Spring Boot 4.0, Spring Security (JWT), Spring Data JPA, Flyway, MySQL 8.4
- Frontend: React 19, Vite 8, Redux Toolkit, React Router, MUI, Tailwind CSS 4
- ERD, quy tắc nghiệp vụ, API: `docs/DESIGN.md`. Đọc phần liên quan trước khi lập kế hoạch, sửa hoặc đánh giá nghiệp vụ và API.
- Cách cài đặt và chạy cho người dùng: `README.md`

## Cấu trúc

```
docs/DESIGN.md                          thiết kế
docker-compose.yml                      chỉ MySQL, cho phát triển
docker-compose.prod.yml                 mysql + backend + frontend (nginx)
backend/src/main/java/com/library/      mỗi tính năng một package: auth, user, genre,
                                        book, policy, loan, fine, payment, common
backend/src/main/resources/application.yml
backend/src/main/resources/db/migration/   migration Flyway
frontend/src/api/                       hàm gọi API theo module
frontend/src/features/                  trang và component theo tính năng
                                        (admin, desk, catalog, loans, fines, ...)
frontend/src/components/                component dùng chung
frontend/vite.config.js                 chuyển tiếp /api sang backend khi chạy dev
```

Đặt code mới vào đúng package hoặc thư mục tính năng có sẵn. Chỉ đưa vào `common` hoặc `components` khi thật sự dùng chung.

## Lệnh kiểm tra

Chạy từ thư mục gốc dự án:

| Việc | Lệnh |
|---|---|
| Biên dịch backend | `(cd backend && ./mvnw clean compile)` |
| Test backend | `(cd backend && ./mvnw clean test)` |
| Lint frontend | `(cd frontend && npm run lint)` |
| Build frontend | `(cd frontend && npm run build)` |

- Sửa phần nào thì chạy lệnh của phần đó. Sửa API thì chạy cả hai phần.
- Luôn giữ `clean` ở backend: `target/` có thể còn migration cũ và gây lỗi `Found more than one migration with version`.
- Không chạy `./mvnw spring-boot:run` hay `npm run dev` để kiểm tra, vì hai lệnh này không tự kết thúc.
- Test cần DB mà MySQL chưa chạy thì báo rõ, không ghi là đạt.
- Frontend: xem `frontend/package.json` có script `test` không. Nếu không có, chạy lint và build, ghi rõ phần giao diện chưa có test tự động. Không tự cài framework test khi kế hoạch không yêu cầu.

## Quy tắc bắt buộc

### Migration Flyway
- KHÔNG sửa, đổi tên hay xoá migration đã commit hoặc đã chạy.
- Đổi cấu trúc DB thì thêm file mới. Xem số lớn nhất trong `db/migration/` rồi cộng 1.
- Entity JPA phải khớp với migration, vì backend kiểm tra schema khi khởi động.

### Phân quyền
| Vai trò | Quyền |
|---|---|
| Khách | Xem, tìm và lọc sách |
| MEMBER | Xem và tự gia hạn sách của mình, xem phạt của mình |
| LIBRARIAN | Tìm bạn đọc, cho mượn, nhận trả, gia hạn tại quầy |
| ADMIN | Mọi quyền của LIBRARIAN; quản lý sách, thể loại, người dùng, phạt, chính sách |

- Kiểm tra quyền ở backend. Ẩn nút trên giao diện không được tính là phân quyền.
- MEMBER chỉ được truy cập dữ liệu của chính mình.

### Nghiệp vụ
- Giới hạn mượn giống nhau cho mọi bạn đọc và lấy từ cấu hình, không viết cứng trong code: `LOAN_MAX_ACTIVE` (mặc định 2), `LOAN_PERIOD_DAYS` (14), `LOAN_MAX_RENEWALS` (1).
- Mỗi lần gia hạn cộng thêm `LOAN_PERIOD_DAYS` ngày.
- Nhận trả có ba tình trạng sách: Tốt, Hư hỏng, Mất.
- Tiền phạt chỉ thu tại quầy. Không thêm thanh toán online.

### Thời gian
- DB lưu theo UTC.
- "Hôm nay", hạn trả và tiền phạt tính theo `app.zone` (mặc định `Asia/Ho_Chi_Minh`). Không dùng múi giờ mặc định của máy.

### Bảo mật và dữ liệu
- KHÔNG đọc, sửa hay commit `.env`. Cần biết tên biến thì đọc `.env.example`.
- Thêm biến môi trường thì cập nhật `.env.example`, bảng biến trong `README.md`, và `docker-compose.prod.yml` nếu backend cần.
- Không ghi mật khẩu, JWT hay `JWT_SECRET` vào code, log hoặc file bàn giao.
- Không bỏ cờ `Secure` của cookie đăng nhập.
- KHÔNG chạy `docker compose down -v`: lệnh này xoá toàn bộ dữ liệu.

## Trọng tâm theo vai trò

- **planner:** nêu rõ package và thư mục bị ảnh hưởng, vai trò nào được dùng, có cần migration mới không, API có đổi không. Yêu cầu trái với `docs/DESIGN.md` thì đưa vào `CÂU HỎI CÒN BỎ NGỎ`.
- **coder:** đổi API thì sửa cả backend lẫn `frontend/src/api/`. Kế hoạch có yêu cầu thì cập nhật `docs/DESIGN.md`.
- **tester:** ưu tiên giới hạn mượn và gia hạn, quá hạn quanh nửa đêm giờ Việt Nam, tính phạt, tồn kho khi mượn và trả, truy cập sai vai trò.
- **reviewer:** ra `CHAN` nếu sửa migration cũ, lộ bí mật, thiếu kiểm tra quyền ở backend, hoặc có nguy cơ mất dữ liệu.
