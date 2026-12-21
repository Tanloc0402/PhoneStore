# Hướng dẫn cài đặt và chạy PHONEStore (Windows)

## 1. Yêu cầu phần mềm

| Phần mềm | Phiên bản yêu cầu | Phiên bản đã kiểm tra trên máy phát triển |
|---|---|---|
| JDK | 17 trở lên (mã nguồn biên dịch cho Java 17) | Temurin 21.0.11 |
| Maven | 3.9+ | 3.10.0 |
| Node.js | 20+ | 25.9.0 (npm 11.12.1) |
| MySQL Server | 8.0+ | 9.1.0 |
| MySQL Workbench | tùy chọn | 8.0 |
| Trình duyệt | Chrome / Edge / Firefox bản mới | Chrome |

Kiểm tra nhanh trong PowerShell:

```powershell
java -version
mvn -v
node -v
npm -v
mysql --version      # hoặc kiểm tra service: Get-Service *mysql*
```

### 1.1 Cài Java 17
1. Tải **Eclipse Temurin JDK 17** (hoặc 21) tại https://adoptium.net → chọn bản Windows x64 `.msi`.
2. Khi cài, tích chọn **Set JAVA_HOME** và **Add to PATH**.
3. Mở PowerShell mới, chạy `java -version`.

### 1.2 Cài Maven
1. Tải `apache-maven-3.9.x-bin.zip` tại https://maven.apache.org/download.cgi, giải nén vào `C:\Program Files\apache-maven`.
2. Thêm `C:\Program Files\apache-maven\bin` vào biến môi trường `Path`.
3. Chạy `mvn -v`.

### 1.3 Cài Node.js
Tải bản LTS tại https://nodejs.org, cài mặc định, kiểm tra `node -v` và `npm -v`.

### 1.4 Cài MySQL
1. Tải **MySQL Installer for Windows** tại https://dev.mysql.com/downloads/installer/.
2. Chọn MySQL Server 8.x và MySQL Workbench. Đặt mật khẩu cho tài khoản `root` và ghi nhớ.
3. Cho MySQL chạy như Windows Service (cổng mặc định 3306).

## 2. Tạo database

Xem chi tiết tại [database/README_DATABASE.md](../database/README_DATABASE.md). Tóm tắt – chạy bằng tài khoản root:

```sql
CREATE DATABASE phonestore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'phonestore'@'localhost' IDENTIFIED BY 'DAT_MAT_KHAU_MANH_CUA_BAN';
GRANT ALL PRIVILEGES ON phonestore.* TO 'phonestore'@'localhost';
FLUSH PRIVILEGES;
```

Bảng và dữ liệu mẫu sẽ do Backend (Flyway) tự tạo ở lần chạy đầu.

## 3. Cấu hình môi trường (mật khẩu & secret)

Mật khẩu MySQL và JWT secret **không** được ghi trong mã nguồn. Backend đọc chúng từ biến môi trường hoặc file `backend/.env` (đã nằm trong `.gitignore`).

```powershell
cd backend
copy .env.example .env
notepad .env
```

Điền các giá trị:

| Biến | Ý nghĩa | Ví dụ |
|---|---|---|
| `DB_URL` | Chuỗi kết nối JDBC | `jdbc:mysql://localhost:3306/phonestore?useUnicode=true&characterEncoding=utf8&serverTimezone=Asia/Ho_Chi_Minh` |
| `DB_USERNAME` | User MySQL của ứng dụng | `phonestore` |
| `DB_PASSWORD` | Mật khẩu đã đặt ở bước 2 | *(mật khẩu của bạn)* |
| `JWT_SECRET` | Chuỗi bí mật ký JWT, **≥ 32 ký tự ngẫu nhiên** | xem lệnh sinh bên dưới |
| `JWT_ACCESS_MINUTES` | Thời hạn access token (phút) | `30` |
| `JWT_REFRESH_DAYS` | Thời hạn refresh token (ngày) | `7` |
| `COOKIE_SECURE` | `true` khi chạy HTTPS | `false` (localhost) |
| `CORS_ALLOWED_ORIGINS` | Địa chỉ Frontend được phép gọi API | `http://localhost:5173,http://127.0.0.1:5173` |

Sinh JWT secret ngẫu nhiên bằng PowerShell:

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

> Nếu bỏ trống `JWT_SECRET` (mặc định trong `.env.example`), Backend tự sinh secret ngẫu nhiên mỗi lần khởi động – chạy được ngay, chỉ là phải đăng nhập lại sau mỗi lần restart Backend. **Không** dùng chuỗi mẫu công khai làm secret.

Frontend:

```powershell
cd frontend
copy .env.example .env      # VITE_API_BASE_URL=http://localhost:8080/api
```

## 4. Chạy Backend

```powershell
cd backend
mvn clean test          # chạy unit test
mvn clean package       # đóng gói target\phonestore-backend-1.0.0.jar
java -jar target\phonestore-backend-1.0.0.jar
```

Hoặc chạy nhanh khi phát triển: `mvn spring-boot:run`.

Lưu ý: phải chạy lệnh trong thư mục `backend` để Spring đọc được file `.env`.

Khởi động thành công khi log có dòng `Started PhoneStoreApplication`. API: http://localhost:8080/api (ví dụ http://localhost:8080/api/products).

## 5. Chạy Frontend

```powershell
cd frontend
npm install
npm run dev
```

Mở trình duyệt: **http://localhost:5173**

> Hãy mở bằng `localhost` (không dùng `127.0.0.1`) để cookie phiên đăng nhập (SameSite=Strict) hoạt động cùng API `localhost:8080`.

Build bản production: `npm run build` (kết quả ở `frontend/dist`), xem thử bằng `npm run preview`.

## 6. Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | admin@phonestore.vn | Admin@123 |
| Khách hàng | customer@phonestore.vn | Customer@123 |

Tạo dữ liệu đơn hàng demo cho Dashboard (tùy chọn, Backend đang chạy): `node tests\seed-demo-orders.mjs`.

## 7. Kiểm tra sau khi cài đặt

**Kiểm tra chỉ đọc (an toàn, không thay đổi dữ liệu):**

```powershell
# Backend dang chay: kiem tra moi API ma Frontend dung + phan quyen (36 ca)
node tests\readonly-check-api.mjs

# Backend + Frontend dang chay: duyet trang khach hang va 12 trang quan tri bang Chrome/Edge (29 ca)
cd tests
npm install
node readonly-check-ui.mjs
```

**Kiểm thử đầy đủ (có ghi dữ liệu):**

```powershell
node tests\api-e2e.mjs          # 104 ca: dang ky, dat hang, huy don, khoa tai khoan...
cd tests; node ui-smoke.mjs      # 33 ca: dang ky, dat hang qua giao dien, chup lai anh docs/screenshots
```

> Hai script này **tạo thêm tài khoản, sản phẩm, đơn hàng test** và `ui-smoke.mjs` ghi đè ảnh trong `docs/screenshots/`. Chỉ chạy trên database dùng để thử; muốn quay về dữ liệu sạch hãy reset database theo [database/README_DATABASE.md](../database/README_DATABASE.md).

## 8. Xử lý sự cố thường gặp

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| `Access denied for user 'phonestore'@'localhost'` | Sai `DB_USERNAME`/`DB_PASSWORD` trong `backend/.env`, hoặc chưa chạy lệnh `GRANT`. |
| `Communications link failure` | MySQL chưa chạy. Mở `services.msc` và Start service MySQL. |
| `Port 8080 was already in use` | Đặt `SERVER_PORT=8081` trong `.env` và sửa `VITE_API_BASE_URL` tương ứng. |
| Frontend báo "Không thể kết nối tới máy chủ" | Backend chưa chạy hoặc sai `VITE_API_BASE_URL`; khởi động lại `npm run dev` sau khi sửa `.env`. |
| Lỗi CORS trong Console trình duyệt | Thêm địa chỉ Frontend vào `CORS_ALLOWED_ORIGINS`. |
| F5 bị đăng xuất | Đang mở bằng `127.0.0.1`; hãy dùng `http://localhost:5173`. |
| Ảnh sản phẩm hiện "Chưa có hình ảnh" | Máy không có Internet (ảnh mẫu là URL công khai) – giao diện tự dùng ảnh mặc định. |
