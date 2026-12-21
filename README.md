# PHONEStore – Website bán điện thoại

Đồ án môn học: website thương mại điện tử bán điện thoại di động, thanh toán khi nhận hàng (COD), gồm cửa hàng cho khách và trang quản trị cho admin.

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Security + JWT, BCrypt, Spring Data JPA (Hibernate), Bean Validation, Flyway, Maven |
| Frontend | React 19, Vite, JavaScript (JSX), Bootstrap 5, React Router 7, Axios, Context API, React Icons, Chart.js |
| Database | MySQL 8+ (utf8mb4, InnoDB) – 17 bảng, dữ liệu mẫu 23 điện thoại |

---

## Cài đặt và chạy (Windows, khoảng 10 phút)

### Bước 0 – Phần mềm cần có

| Phần mềm | Phiên bản | Kiểm tra |
|---|---|---|
| JDK | 17 trở lên | `java -version` |
| Maven | 3.9 trở lên | `mvn -v` |
| Node.js | 20 trở lên | `node -v` |
| MySQL Server | 8.0 trở lên, đang chạy | `Get-Service *mysql*` |

### Bước 1 – Tạo database và user MySQL

Mở MySQL Workbench (hoặc `mysql -u root -p`) bằng tài khoản root, chạy:

```sql
CREATE DATABASE phonestore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'phonestore'@'localhost' IDENTIFIED BY 'DAT_MAT_KHAU_CUA_BAN';
GRANT ALL PRIVILEGES ON phonestore.* TO 'phonestore'@'localhost';
FLUSH PRIVILEGES;
```

Không cần tạo bảng: Backend tự tạo bảng và dữ liệu mẫu (Flyway) ở lần chạy đầu. Cách thay thế là import file `database/phonestore.sql`, xem [database/README_DATABASE.md](database/README_DATABASE.md).

### Bước 2 – Chạy Backend (cửa sổ PowerShell thứ nhất)

```powershell
cd backend
copy .env.example .env
notepad .env          # sua DB_PASSWORD = mat khau o Buoc 1 (cac dong khac giu nguyen)
mvn clean package     # build + chay 24 unit test
java -jar target\phonestore-backend-1.0.0.jar
```

Chạy thành công khi thấy dòng `Started PhoneStoreApplication`. Kiểm tra nhanh: mở http://localhost:8080/api/products phải thấy dữ liệu JSON.

> `JWT_SECRET` trong `.env` để trống thì Backend tự sinh secret ngẫu nhiên (phải đăng nhập lại sau mỗi lần restart). Muốn cố định, tạo chuỗi ngẫu nhiên ≥ 32 ký tự bằng lệnh `powershell -c "[Convert]::ToBase64String((1..48|%{Get-Random -Max 256}))"` rồi điền vào `JWT_SECRET`.

### Bước 3 – Chạy Frontend (cửa sổ PowerShell thứ hai)

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

### Bước 4 – Mở trình duyệt

| Trang | Địa chỉ |
|---|---|
| Cửa hàng | **http://localhost:5173** |
| Quản trị | http://localhost:5173/admin |
| REST API | http://localhost:8080/api |

> Hãy dùng `localhost`, không dùng `127.0.0.1`. Cookie đăng nhập (SameSite=Strict) chỉ hoạt động khi Frontend và API cùng tên miền `localhost`.

### Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | admin@phonestore.vn | Admin@123 |
| Khách hàng | customer@phonestore.vn | Customer@123 |

Hai tài khoản này được tạo sẵn bởi migration Flyway (mật khẩu lưu dạng BCrypt). Mật khẩu trên **chỉ dùng khi chạy trên máy (local)**.

> **Bản online:** mật khẩu admin `Admin@123` bị vô hiệu hóa. Khi chạy profile `prod`, backend bắt buộc có biến môi trường `ADMIN_PASSWORD` (≥ 12 ký tự, nhập trên Render Dashboard) và tự thay mật khẩu demo của admin bằng giá trị này; thiếu biến thì backend không khởi động. Mật khẩu admin online được gửi riêng cho giảng viên, không ghi trong repository. Tài khoản khách hàng demo vẫn dùng `Customer@123`.

Mã giảm giá để thử khi thanh toán: `WELCOME10`, `GIAM300K`, `FLAGSHIP1TR`.

Database mới cài chỉ có sản phẩm, tài khoản và mã giảm giá, chưa có đơn hàng. Muốn Dashboard có số liệu doanh thu, chạy thêm (Backend đang chạy): `node tests\seed-demo-orders.mjs`. Lệnh này tạo 7 đơn hàng ở đủ trạng thái và 3 đánh giá.

### Kiểm tra nhanh sau khi cài (không thay đổi dữ liệu)

```powershell
node tests\readonly-check-api.mjs                          # 36 ca: moi API + phan quyen
cd tests; npm install; node readonly-check-ui.mjs          # 29 ca: duyet giao dien bang Chrome/Edge
```

Lỗi thường gặp: sai `DB_PASSWORD` trong `backend/.env` (Backend báo `Access denied`), cổng 8080/5173 đang bị chiếm, hoặc mở web bằng `127.0.0.1` thay vì `localhost` (lỗi CORS / cookie).

---

## Chức năng

**Khách hàng:**
- Xem, tìm kiếm, lọc (thương hiệu, danh mục, giá, còn hàng, khuyến mãi), sắp xếp, phân trang sản phẩm.
- Xem chi tiết và đánh giá sản phẩm.
- Đăng ký, đăng nhập; hồ sơ cá nhân và đổi mật khẩu.
- Giỏ hàng, sổ địa chỉ, đặt hàng COD có mã giảm giá.
- Xem lịch sử, chi tiết đơn; hủy đơn đang chờ xác nhận.
- Đánh giá sản phẩm đã mua.

**Quản trị viên:**
- Dashboard và thống kê doanh thu.
- Quản lý sản phẩm (upload ảnh, thông số kỹ thuật, tồn kho), danh mục, thương hiệu.
- Quản lý đơn hàng: đi theo luồng trạng thái, xác nhận đã thu tiền COD.
- Quản lý khách hàng (khóa/mở khóa), mã giảm giá, đánh giá (ẩn/hiện).

**Các điểm kỹ thuật chính:**
- JWT access token chỉ giữ trong bộ nhớ trình duyệt. Refresh token nằm trong cookie HttpOnly, DB chỉ lưu hash SHA-256 và token được xoay vòng sau mỗi lần dùng.
- Phân quyền ADMIN/CUSTOMER được kiểm tra ở Backend.
- Giá tiền do Backend tính, bỏ qua giá client gửi lên.
- Khóa dòng `SELECT … FOR UPDATE` để không bán vượt kho; hủy đơn chỉ hoàn kho đúng một lần.

## Cấu trúc thư mục

```
PHONEStore/
├── backend/            Spring Boot REST API
│   ├── .env.example    Mẫu cấu hình – sao chép thành .env (không commit .env)
│   └── src/main/resources/db/migration/   Flyway V1..V5 (schema + dữ liệu mẫu)
├── frontend/           React + Vite
├── render.yaml         Cấu hình triển khai Render (Backend Docker + TiDB Cloud)
├── database/           phonestore.sql, README_DATABASE.md
└── tests/              Script kiểm thử API / giao diện
```

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [database/README_DATABASE.md](database/README_DATABASE.md) | Tạo / import / reset database |

## Kiểm thử

| Bộ kiểm thử | Lệnh | Ghi dữ liệu? | Kết quả gần nhất |
|---|---|---|---|
| Unit test Backend | `cd backend; mvn clean test` | Không | 24/24 PASS |
| API chỉ đọc | `node tests\readonly-check-api.mjs` | Không | 36/36 PASS |
| Giao diện chỉ đọc | `cd tests; node readonly-check-ui.mjs` | Không | 29/29 PASS |
| API end-to-end đầy đủ | `node tests\api-e2e.mjs` | **Có** (tài khoản, sản phẩm, đơn test) | 104/104 PASS |
| Giao diện đầy đủ + chụp ảnh | `cd tests; node ui-smoke.mjs` | **Có** (đăng ký, đặt hàng; ảnh chụp lưu vào `tests/screenshots/`) | 33/33 PASS |
