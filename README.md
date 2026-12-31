# Hệ thống quản lý thư viện

Đồ án web quản lý thư viện: bạn đọc tra cứu sách online; thủ thư cho mượn/nhận trả sách tại quầy; admin quản lý danh mục và phạt.

- **Backend:** Java 17, Spring Boot 4.0, Spring Security (JWT), Spring Data JPA, Flyway, MySQL 8.4
- **Frontend:** React 19 + Vite 8, Redux Toolkit, React Router, MUI, Tailwind CSS 4
- Thiết kế chi tiết (ERD, quy tắc nghiệp vụ, API): [docs/DESIGN.md](docs/DESIGN.md)

## Mục lục

1. [Tính năng](#tính-năng)
2. [Yêu cầu phần mềm](#yêu-cầu-phần-mềm)
3. [Cấu hình (bắt buộc trước khi chạy)](#cấu-hình-bắt-buộc-trước-khi-chạy)
4. [Cách 1: Chạy toàn bộ bằng Docker](#cách-1-chạy-toàn-bộ-bằng-docker)
5. [Cách 2: Chạy chế độ phát triển](#cách-2-chạy-chế-độ-phát-triển)
6. [Tài khoản và dùng thử](#tài-khoản-và-dùng-thử)
7. [Chuyển sang máy khác](#chuyển-sang-máy-khác)
8. [Biến môi trường](#biến-môi-trường)
9. [Xử lý sự cố](#xử-lý-sự-cố)
10. [Cấu trúc thư mục](#cấu-trúc-thư-mục)

## Tính năng

| Vai trò | Chức năng |
|---|---|
| Khách | Xem danh mục, tìm theo tên/tác giả/ISBN, lọc theo thể loại, xem chi tiết sách |
| Bạn đọc (MEMBER) | Đăng ký/đăng nhập; xem và tự gia hạn sách đang mượn; xem tiền phạt (trả tại quầy) |
| Thủ thư (LIBRARIAN) | **Quầy thủ thư**: tìm bạn đọc, cho mượn, nhận trả, gia hạn. **Mượn / Trả**: danh sách mọi lượt mượn theo tab, cho mượn, nhận trả kèm tình trạng sách (Tốt/Hư hỏng/Mất) và xem trước tiền phạt. |
| Quản trị (ADMIN) | Mọi quyền của thủ thư; sách và tồn kho; cây thể loại (kéo-thả); người dùng (vai trò, khóa tài khoản, xem lượt mượn/phạt); phạt (thu tiền tại quầy, miễn phạt, quy tắc phạt); cài đặt chính sách |

Mọi bạn đọc có cùng giới hạn mượn, đặt bằng biến môi trường `LOAN_MAX_ACTIVE`, `LOAN_PERIOD_DAYS`, `LOAN_MAX_RENEWALS`. Tiền phạt chỉ thu tại quầy.

## Yêu cầu phần mềm

| Phần mềm | Phiên bản | Cần cho |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | bản mới | Cả hai cách chạy (MySQL luôn chạy trong Docker) |
| JDK | 17 | Chỉ Cách 2 (chạy backend trên máy) |
| Node.js | 20.19+ hoặc 22.12+ | Chỉ Cách 2 (chạy frontend trên máy) |

Kiểm tra nhanh:

```bash
docker --version
java -version     # phải là 17
node --version    # 20.19+ hoặc 22.12+
```

Không cần cài Maven: dự án có sẵn Maven Wrapper (`./mvnw`, trên Windows CMD dùng `mvnw.cmd`).

## Cấu hình (bắt buộc trước khi chạy)

Mọi cấu hình nằm trong **một file `.env` ở thư mục gốc** dự án. Cả Docker Compose lẫn backend (khi chạy bằng `./mvnw`) đều đọc file này.

**Bước 1. Tạo `.env` từ file mẫu**

```bash
# macOS / Linux / Git Bash
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

**Bước 2. Sửa các giá trị `change-me`** trong `.env`:

```properties
MYSQL_ROOT_PASSWORD=mat-khau-root-cua-ban
MYSQL_DATABASE=library
MYSQL_USER=library
MYSQL_PASSWORD=mat-khau-cua-ban
MYSQL_PORT=3306

JWT_SECRET=<chuỗi ngẫu nhiên, xem bước 3>

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=MatKhauAdmin123

APP_PORT=8081
```

**Bước 3. Sinh `JWT_SECRET`.** Khóa phải dài **ít nhất 32 byte**; nếu ngắn hơn, backend sẽ không khởi động. Dùng một trong hai lệnh sau rồi dán kết quả vào `JWT_SECRET=`:

```powershell
# Windows PowerShell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

```bash
# macOS / Linux / Git Bash
openssl rand -base64 48
```

**Bước 4. Kiểm tra cổng MySQL.** Nếu máy bạn đã có MySQL khác dùng cổng 3306, đổi `MYSQL_PORT` sang cổng trống (ví dụ `3307`). Cổng này chỉ dùng ở Cách 2; ở Cách 1, MySQL không mở cổng ra ngoài.

> **Không commit `.env`** lên git, vì file này chứa mật khẩu. `.env` đã có trong `.gitignore`.

## Cách 1: Chạy toàn bộ bằng Docker

Đây là cách nhanh nhất để chạy thử hoặc demo. Bạn chỉ cần Docker Desktop và file `.env`.

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Mở **http://localhost:8081** (cổng lấy từ `APP_PORT` trong `.env`).

- Gồm 3 container: `mysql` (không mở cổng ra ngoài), `backend` (Spring Boot), `frontend` (nginx phục vụ giao diện và chuyển tiếp `/api` sang backend).
- Lần đầu build mất vài phút. Khi backend khởi động, Flyway tự tạo bảng (các migration V1 → V23).
- Dữ liệu nằm trong volume `mysql-prod-data`, còn ảnh đại diện và ảnh bìa tải lên nằm trong `uploads-prod-data`. Hai volume này tách riêng với dữ liệu của Cách 2.

Các lệnh thường dùng:

```bash
docker compose -f docker-compose.prod.yml logs -f backend   # xem log backend
docker compose -f docker-compose.prod.yml up -d --build     # build lại sau khi sửa code
docker compose -f docker-compose.prod.yml down              # dừng (giữ dữ liệu)
docker compose -f docker-compose.prod.yml down -v           # dừng và XÓA toàn bộ dữ liệu
```

## Cách 2: Chạy chế độ phát triển

Dùng khi sửa code: backend và frontend chạy trên máy, có hot reload; MySQL chạy trong Docker.

Mở **3 cửa sổ terminal** ở thư mục gốc dự án:

```bash
# Terminal 1. MySQL (cổng MYSQL_PORT trong .env). Đợi trạng thái "healthy".
docker compose up -d
docker compose ps
```

```bash
# Terminal 2. Backend: http://localhost:8080 (tự đọc ../.env, Flyway tự tạo/cập nhật bảng)
cd backend
./mvnw clean spring-boot:run
```

```bash
# Terminal 3. Frontend: http://localhost:5173 (Vite chuyển tiếp /api sang cổng 8080)
cd frontend
npm install
npm run dev
```

Mở **http://localhost:5173**.

- Nên dùng `./mvnw clean spring-boot:run` (có `clean`), nhất là sau khi kéo code mới về. Xem lý do ở mục [Xử lý sự cố](#xử-lý-sự-cố).
- Nếu chạy backend từ IntelliJ hoặc VS Code: đặt **thư mục làm việc là `backend/`**, để `../.env` trỏ đúng tới file `.env` ở thư mục gốc.
- Dừng MySQL: `docker compose down` (thêm `-v` để xóa dữ liệu).

**Kiểm tra trước khi nộp hoặc commit:**

```bash
cd backend && ./mvnw clean compile
cd frontend && npm run lint && npm run build
```

## Tài khoản và dùng thử

**Admin.** Lần đầu khởi động, backend tự tạo tài khoản admin từ `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env`, nhưng chỉ khi trong DB **chưa có admin nào**. Đổi hai biến này sau lần chạy đầu tiên thì không có tác dụng.

**Thủ thư.** Đăng ký một tài khoản bình thường, rồi đăng nhập admin → **Người dùng** → bấm biểu tượng *Đổi vai trò* trên dòng người đó → tab **Hồ sơ** → chọn vai trò *Thủ thư* → **Lưu**. Vai trò mới có hiệu lực khi người đó đăng nhập lại (hoặc tối đa sau 15 phút).

**Bạn đọc.** Tự đăng ký ở trang đăng nhập.

**Gợi ý thử một vòng nghiệp vụ:** admin thêm sách → thủ thư cho bạn đọc mượn ở **Mượn / Trả** → để quá hạn rồi nhận trả → phạt được tạo → admin **Ghi nhận** tiền phạt thu tại quầy ở trang **Phạt**.

## Chuyển sang máy khác

Ảnh đại diện và ảnh bìa **tải lên** không nằm trong git, DB chỉ lưu đường dẫn. Chuyển DB sang máy khác thì phải chép kèm ảnh.

- **Cách 2:** chép thư mục `backend/uploads/` sang đúng chỗ đó trên máy mới, cùng với bản dump DB.
- **Cách 1:** ảnh nằm trong volume `uploads-prod-data`. Khi backend đang chạy:

```bash
# máy cũ: lấy ảnh ra thư mục uploads/, rồi chép thư mục này sang thư mục gốc dự án trên máy mới
docker compose -f docker-compose.prod.yml cp backend:/app/uploads/. ./uploads
# máy mới: đưa ảnh vào volume và trả quyền ghi cho backend
docker compose -f docker-compose.prod.yml cp ./uploads/. backend:/app/uploads
docker compose -f docker-compose.prod.yml exec -u root backend chown -R app:app uploads
```

Ảnh bìa của 50 sách mẫu (chế độ phát triển) đi kèm repo trong `frontend/public/seed-covers/`, không cần chép và không cần Internet. Nguồn ảnh: [Open Library](https://openlibrary.org/dev/docs/api/covers).

## Biến môi trường

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | Có | Mật khẩu root của MySQL trong container |
| `MYSQL_DATABASE` | Có | Tên database (ví dụ `library`) |
| `MYSQL_USER`, `MYSQL_PASSWORD` | Có | Tài khoản MySQL mà backend dùng |
| `MYSQL_PORT` | Có | Cổng MySQL trên máy ở Cách 2 (mặc định 3306) |
| `MYSQL_HOST` | Không | Mặc định `localhost`; trong `docker-compose.prod.yml` được đặt sẵn là `mysql` |
| `JWT_SECRET` | Có | Khóa ký JWT, ít nhất 32 byte |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Lần chạy đầu | Tài khoản admin đầu tiên (mật khẩu 8 ký tự đến 72 byte) |
| `APP_PORT` | Không | Cổng của app ở Cách 1 (mặc định 8081) |
| `UPLOADS_DIR` | Không | Thư mục lưu ảnh đại diện và ảnh bìa (mặc định `uploads`, tính từ thư mục chạy backend) |
| `LOAN_MAX_ACTIVE` | Không | Số sách một bạn đọc được mượn cùng lúc (mặc định 2) |
| `LOAN_PERIOD_DAYS` | Không | Số ngày mỗi lần mượn, cũng là số ngày mỗi lần gia hạn cộng thêm (mặc định 14) |
| `LOAN_MAX_RENEWALS` | Không | Số lần gia hạn tối đa mỗi lượt mượn (mặc định 1) |

Thời gian trong DB luôn lưu theo **UTC**. "Hôm nay", hạn trả và tiền phạt được tính theo múi giờ thư viện **`Asia/Ho_Chi_Minh`** (mặc định của `app.zone` trong code).

## Xử lý sự cố

| Triệu chứng | Nguyên nhân và cách sửa |
|---|---|
| Backend báo `Found more than one migration with version …` | Thư mục build `backend/target/` còn file migration cũ (thường sau khi một file migration bị đổi tên). Chạy `./mvnw clean`, hoặc **Rebuild Project** trong IDE, rồi chạy lại |
| Backend báo `Validate failed: Migrations have failed validation` / checksum mismatch | Một file migration **đã chạy** bị sửa nội dung. Không bao giờ sửa migration cũ, hãy thêm file mới `V24__…`. Nếu chỉ là DB thử nghiệm: `docker compose down -v` rồi chạy lại để tạo DB từ đầu |
| Backend báo `Schema-validation: missing column …` | DB chưa chạy đủ migration, hoặc code mới hơn DB. Kiểm tra log Flyway lúc khởi động; với DB thử nghiệm có thể xóa volume như dòng trên |
| Backend không khởi động, nhắc tới `JWT_SECRET` | Khóa quá ngắn hoặc vẫn là `change-me`. Sinh lại theo bước 3 phần Cấu hình |
| `Communications link failure` / không kết nối được MySQL | MySQL chưa chạy hoặc chưa sẵn sàng (`docker compose ps` phải báo `healthy`), hoặc `MYSQL_PORT` trong `.env` khác cổng thật |
| `failed to connect to the docker API` | Docker Desktop chưa bật. Mở Docker Desktop, đợi báo *running* |
| `Port 8080 / 5173 / 3306 was already in use` | Có chương trình khác đang dùng cổng đó. Tắt chương trình đó, hoặc đổi `MYSQL_PORT` / `APP_PORT` trong `.env` |
| Đăng nhập xong nhưng tải lại trang thì bị đăng xuất | Hãy mở app bằng **`localhost`**, không dùng địa chỉ IP. Cookie đăng nhập có cờ `Secure`, và trình duyệt chỉ gửi cookie này qua HTTPS hoặc `localhost` |
| Đổi `ADMIN_EMAIL` trong `.env` nhưng không có admin mới | Admin chỉ được tạo khi DB chưa có admin nào. Dùng admin hiện có để đổi vai trò người khác trong trang **Người dùng** |
| `npm run dev` báo lỗi phiên bản Node | Cần Node 20.19+ hoặc 22.12+ |
| Ảnh tải lên không hiện trên máy khác | Ảnh không đi theo git hay DB, xem [Chuyển sang máy khác](#chuyển-sang-máy-khác). Ở Cách 2 còn phải chạy backend với thư mục làm việc là `backend/`, nếu không backend đọc `uploads/` ở chỗ khác |
| Sách mẫu không có ảnh bìa | Kéo code mới nhất rồi chạy lại backend (`./mvnw clean spring-boot:run`) để Flyway nạp lại dữ liệu mẫu. Còn thiếu thì mở DevTools → Network → Img để xem request ảnh nào lỗi |

## Cấu trúc thư mục

```
.env.example                         mẫu cấu hình (copy thành .env)
docker-compose.yml                   chỉ MySQL, cho chế độ phát triển
docker-compose.prod.yml              toàn bộ app: mysql + backend + frontend (nginx)
docs/DESIGN.md                       thiết kế: ERD, quy tắc nghiệp vụ, API

backend/
  src/main/java/com/library/         mỗi tính năng một package:
                                     auth, user, genre, book, policy,
                                     loan, fine, payment, common
  src/main/resources/application.yml cấu hình Spring (đọc giá trị từ .env)
  src/main/resources/db/migration/   migration Flyway V1 → V23 (chỉ thêm file mới, không sửa file cũ)

frontend/
  src/api/                           hàm gọi API theo module
  src/features/                      trang và component theo tính năng
                                     (admin, desk, catalog, loans, fines, ...)
  src/components/                    component dùng chung (bảng, layout, menu, ...)
  vite.config.js                     chuyển tiếp /api sang backend khi chạy dev
```
