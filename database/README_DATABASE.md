# Database PHONEStore

- Hệ quản trị: **MySQL 8.0+** (đã chạy thực tế trên MySQL 9.1.0)
- Tên database: `phonestore` – charset `utf8mb4`, collation `utf8mb4_unicode_ci`, engine `InnoDB`
- 17 bảng nghiệp vụ + 1 bảng `flyway_schema_history` do Flyway quản lý.
- Schema đầy đủ: `backend/src/main/resources/db/migration/V1__create_schema.sql` (và `database/phonestore.sql`)

## Có 2 cách tạo database

### Cách 1 (khuyến nghị): để Backend tự tạo bằng Flyway

1. Tạo database rỗng và một tài khoản MySQL riêng cho ứng dụng (chạy bằng tài khoản root trong MySQL Workbench hoặc `mysql`):

   ```sql
   CREATE DATABASE phonestore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'phonestore'@'localhost' IDENTIFIED BY 'DAT_MAT_KHAU_MANH_CUA_BAN';
   GRANT ALL PRIVILEGES ON phonestore.* TO 'phonestore'@'localhost';
   FLUSH PRIVILEGES;
   ```

2. Điền `DB_USERNAME`, `DB_PASSWORD` vào `backend/.env` (xem `backend/.env.example`).
3. Chạy Backend. Flyway tự chạy lần lượt:
   - `V1__create_schema.sql` – tạo toàn bộ bảng, khóa, ràng buộc, index
   - `V2__seed_roles_brands_categories.sql` – vai trò, 5 thương hiệu, 3 danh mục
   - `V3__seed_products.sql` – 23 điện thoại kèm ảnh và thông số kỹ thuật
   - `V4__seed_demo_users_coupons.sql` – tài khoản demo, giỏ hàng, địa chỉ, mã giảm giá

Các lần khởi động sau Flyway chỉ chạy migration mới, **không xóa dữ liệu** (`ddl-auto=validate`, `flyway.clean-disabled=true`).

### Cách 2: chạy file `phonestore.sql` bằng MySQL Workbench

1. Mở MySQL Workbench → kết nối tới MySQL Server bằng tài khoản root.
2. `File → Open SQL Script...` → chọn `database/phonestore.sql`.
3. Bấm biểu tượng tia sét (Execute) để chạy toàn bộ script. Script tự `CREATE DATABASE phonestore` và `USE phonestore`.
4. Tạo user ứng dụng như bước 1 ở Cách 1 (bỏ dòng `CREATE DATABASE`).

Hoặc bằng dòng lệnh:

```powershell
mysql -u root -p --default-character-set=utf8mb4 < database\phonestore.sql
```

Khi Backend khởi động lần đầu trên database tạo bằng file SQL, Flyway sẽ "baseline" ở phiên bản 4 (cấu hình `spring.flyway.baseline-on-migrate=true`, `baseline-version=4`) và không chạy lại V1–V4. Đã kiểm tra thực tế: log `Successfully baselined schema with version: 4`.

## Tài khoản demo có sẵn (mật khẩu đã mã hóa BCrypt trong DB)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| ADMIN | admin@phonestore.vn | Admin@123 |
| CUSTOMER | customer@phonestore.vn | Customer@123 |

> Đây là tài khoản **demo cho môi trường học tập**. Khi triển khai thật phải đổi mật khẩu.

## Mã giảm giá mẫu

| Mã | Ưu đãi | Đơn tối thiểu |
|---|---|---|
| WELCOME10 | Giảm 10%, tối đa 500.000đ | 3.000.000đ |
| GIAM300K | Giảm 300.000đ | 5.000.000đ |
| FLAGSHIP1TR | Giảm 1.000.000đ | 20.000.000đ |
| HETHAN2023 | Mã đã hết hạn (để kiểm thử) | – |

## Dữ liệu đơn hàng demo (tùy chọn)

Database mới tạo chưa có đơn hàng nên Dashboard doanh thu = 0. Để có dữ liệu khi trình diễn, chạy (Backend đang chạy):

```powershell
node tests\seed-demo-orders.mjs
```

Script đặt 7 đơn hàng **qua API** (đúng quy trình giỏ hàng → đặt COD → admin xử lý): 3 hoàn thành, 1 đang giao, 1 đã xác nhận, 1 chờ xác nhận, 1 đã hủy, kèm 3 đánh giá; đồng thời tạo khách hàng thứ hai `binh.tran@phonestore.vn` / `Customer@123`.

## Làm lại database từ đầu

```sql
DROP DATABASE phonestore;
CREATE DATABASE phonestore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Sau đó khởi động lại Backend (Flyway sẽ tạo lại toàn bộ).
