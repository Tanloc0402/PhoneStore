# Thiết kế cơ sở dữ liệu – PHONEStore

- DBMS: MySQL 8.0+ (đã chạy trên MySQL 9.1.0), engine **InnoDB** (hỗ trợ transaction, khóa dòng, khóa ngoại), charset **utf8mb4** / collation `utf8mb4_unicode_ci` (lưu đầy đủ tiếng Việt, emoji).
- Số bảng nghiệp vụ: **17** (15 bảng tối thiểu theo đề bài + `refresh_tokens` + `order_status_histories`).
- Mã nguồn DDL: `backend/src/main/resources/db/migration/V1__create_schema.sql` (Flyway) – bản gộp: `database/phonestore.sql`.
- Sơ đồ ERD (PlantUML): [diagrams/erd.puml](diagrams/erd.puml).

## 1. Nguyên tắc thiết kế

| Nguyên tắc | Áp dụng |
|---|---|
| Khóa chính | Mọi bảng dùng `id BIGINT AUTO_INCREMENT` (khóa thay thế, ổn định, không mang nghĩa nghiệp vụ). |
| Khóa ngoại | Mọi quan hệ đều có `FOREIGN KEY`; chọn hành vi `ON DELETE` theo nghiệp vụ (CASCADE cho dữ liệu phụ thuộc, SET NULL để giữ lịch sử, mặc định NO ACTION – **chặn xóa** – cho `users.role_id`, `products.brand_id`, `products.category_id`, `orders.user_id`). |
| Unique | email, phone, slug, sku, mã giảm giá, mã đơn hàng, (cart_id, product_id), (product_id, user_id) cho review… |
| Check | giá > 0, giá KM ≤ giá gốc, tồn kho ≥ 0, số lượng > 0, rating 1–5, trạng thái thuộc tập hợp hợp lệ, ngày kết thúc > ngày bắt đầu… |
| Index | trên khóa ngoại và các cột thường lọc/sắp xếp (`order_status`, `placed_at`, `final_price`, `created_at`…). |
| Chuẩn hóa 3NF | Thông tin thương hiệu, danh mục, ảnh, thông số tách bảng riêng; không lặp dữ liệu phụ thuộc bắc cầu. |
| Phi chuẩn hóa có chủ đích | `order_items` lưu **snapshot** tên, SKU, đơn giá; `orders` lưu snapshot người nhận/địa chỉ – để đơn hàng cũ không thay đổi khi sản phẩm/địa chỉ bị sửa/xóa (yêu cầu pháp lý & kế toán). `products.final_price` là **cột sinh tự động** (`COALESCE(sale_price, price)`) phục vụ lọc/sắp xếp theo giá bán thực tế, không thể lệch dữ liệu. |
| Thời gian | `DATETIME(6)` với `DEFAULT CURRENT_TIMESTAMP(6)` / `ON UPDATE`. |
| Không xóa dữ liệu khi khởi động | `spring.jpa.hibernate.ddl-auto=validate`, `spring.flyway.clean-disabled=true`. |

## 2. Quan hệ giữa các bảng

| Quan hệ | Loại | Ghi chú |
|---|---|---|
| roles – users | 1 – N | Mỗi user có đúng 1 vai trò (ADMIN / CUSTOMER) |
| users – carts | **1 – 1** | `carts.user_id UNIQUE` – mỗi khách một giỏ hàng |
| users – addresses | 1 – N | Tối đa 10 địa chỉ (kiểm tra ở Backend) |
| users – orders | 1 – N | |
| users – refresh_tokens | 1 – N | Một user có thể đăng nhập nhiều thiết bị |
| brands – products, categories – products | 1 – N | |
| products – product_images, product_specifications | 1 – N | |
| carts – products (qua **cart_items**) | **N – N** | `UNIQUE(cart_id, product_id)` |
| orders – products (qua **order_items**) | **N – N** | |
| users – products (qua **reviews**) | **N – N** | `UNIQUE(product_id, user_id)` – mỗi người 1 đánh giá / sản phẩm |
| orders – payments | **1 – 1** | `payments.order_id UNIQUE` |
| orders – order_status_histories | 1 – N | Nhật ký chuyển trạng thái |
| coupons – orders | 1 – N | Đơn có thể dùng 0 hoặc 1 mã |

## 3. Chi tiết các bảng

Ký hiệu: **PK** khóa chính, **FK** khóa ngoại, **UQ** unique, **NN** not null.

### 3.1 `roles` – Vai trò
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| name | VARCHAR(30) | NN, UQ, CHECK IN ('ADMIN','CUSTOMER') | Tên vai trò |
| description | VARCHAR(255) | | |

### 3.2 `users` – Người dùng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| role_id | BIGINT | NN, FK → roles.id | Vai trò |
| full_name | VARCHAR(100) | NN, INDEX | Họ tên |
| email | VARCHAR(150) | NN, UQ | Email đăng nhập (lưu chữ thường) |
| phone | VARCHAR(20) | UQ | Số điện thoại |
| password_hash | VARCHAR(100) | NN | Mật khẩu mã hóa **BCrypt** – không bao giờ trả ra API |
| avatar_url | VARCHAR(500) | | |
| is_active | BOOLEAN | NN, mặc định TRUE | FALSE = bị khóa |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.3 `refresh_tokens` – Phiên đăng nhập
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | NN, FK → users.id (CASCADE) | |
| token_hash | CHAR(64) | NN, UQ | SHA-256 của refresh token (không lưu token gốc) |
| expires_at | DATETIME(6) | NN | Hết hạn sau 7 ngày (cấu hình) |
| revoked | BOOLEAN | NN | Đã thu hồi (đăng xuất, xoay vòng, đổi mật khẩu, bị khóa) |
| created_at | DATETIME(6) | NN | |

### 3.4 `addresses` – Địa chỉ giao hàng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| user_id | BIGINT | NN, FK → users.id (CASCADE) | |
| recipient_name | VARCHAR(100) | NN | Người nhận |
| phone | VARCHAR(20) | NN | |
| province, district, ward | VARCHAR(100) | NN | Tỉnh, quận, phường |
| street_address | VARCHAR(255) | NN | Số nhà, đường |
| is_default | BOOLEAN | NN | Địa chỉ mặc định (Backend đảm bảo mỗi user chỉ 1) |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.5 `brands` – Thương hiệu / 3.6 `categories` – Danh mục
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| name | VARCHAR(100) | NN, UQ | |
| slug | VARCHAR(120) | NN, UQ | Đường dẫn thân thiện |
| logo_url *(chỉ brands)* | VARCHAR(500) | | |
| description | VARCHAR(1000) | | |
| is_active | BOOLEAN | NN | Tắt → toàn bộ sản phẩm thuộc nhóm bị ẩn khỏi cửa hàng |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.7 `products` – Sản phẩm
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| brand_id | BIGINT | NN, FK → brands.id | |
| category_id | BIGINT | NN, FK → categories.id | |
| name | VARCHAR(200) | NN, INDEX | |
| slug | VARCHAR(220) | NN, UQ | |
| sku | VARCHAR(50) | NN, UQ | Mã hàng |
| short_description | VARCHAR(500) | | |
| description | TEXT | | |
| price | DECIMAL(15,2) | NN, CHECK > 0 | Giá gốc |
| sale_price | DECIMAL(15,2) | CHECK NULL hoặc 0 < sale ≤ price | Giá khuyến mãi |
| final_price | DECIMAL(15,2) | Cột sinh STORED, INDEX | `COALESCE(sale_price, price)` |
| stock_quantity | INT | NN, CHECK ≥ 0 | Tồn kho – DB chặn tồn kho âm |
| thumbnail_url | VARCHAR(500) | | Ảnh đại diện |
| is_featured | BOOLEAN | NN | Nổi bật |
| is_active | BOOLEAN | NN | Đang kinh doanh |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.8 `product_images`
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| product_id | BIGINT | NN, FK → products.id (CASCADE) | |
| image_url | VARCHAR(500) | NN | |
| sort_order | INT | NN | Thứ tự hiển thị |

### 3.9 `product_specifications`
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| product_id | BIGINT | NN, FK → products.id (CASCADE) | |
| spec_name | VARCHAR(100) | NN, UQ(product_id, spec_name) | VD: Chip, RAM |
| spec_value | VARCHAR(500) | NN | |
| sort_order | INT | NN | |

### 3.10 `carts` / 3.11 `cart_items`
| Bảng.Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| carts.id | BIGINT | PK | |
| carts.user_id | BIGINT | NN, **UQ**, FK → users.id (CASCADE) | Quan hệ 1-1 |
| cart_items.id | BIGINT | PK | |
| cart_items.cart_id | BIGINT | NN, FK → carts.id (CASCADE) | |
| cart_items.product_id | BIGINT | NN, FK → products.id (CASCADE) | |
| cart_items.quantity | INT | NN, CHECK > 0 | |
| carts.created_at, carts.updated_at | DATETIME(6) | NN | |
| cart_items.created_at, cart_items.updated_at | DATETIME(6) | NN | |
| UQ(cart_id, product_id) | | | Một sản phẩm chỉ xuất hiện 1 dòng trong giỏ |

Giỏ hàng **không lưu giá** – giá luôn lấy từ `products` khi hiển thị/đặt hàng (tránh dữ liệu trùng lặp, tránh giá cũ).

### 3.12 `coupons` – Mã giảm giá
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| code | VARCHAR(50) | NN, UQ | Lưu chữ hoa |
| description | VARCHAR(255) | | |
| discount_type | VARCHAR(20) | NN, CHECK IN ('PERCENT','FIXED') | |
| discount_value | DECIMAL(15,2) | NN, CHECK > 0 và ≤ 100 nếu PERCENT | |
| max_discount_amount | DECIMAL(15,2) | | Trần giảm cho loại % |
| min_order_value | DECIMAL(15,2) | NN, CHECK ≥ 0 | Giá trị đơn tối thiểu |
| usage_limit | INT | CHECK NULL hoặc > 0 | NULL = không giới hạn |
| used_count | INT | NN, CHECK ≥ 0 | Số lượt đã dùng |
| start_date, end_date | DATETIME(6) | NN, CHECK end > start | Thời gian hiệu lực |
| is_active | BOOLEAN | NN | |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.13 `orders` – Đơn hàng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| order_code | VARCHAR(30) | NN, UQ | VD `PS261222-J56AJ3` |
| user_id | BIGINT | NN, FK → users.id, INDEX | Khách đặt |
| address_id | BIGINT | FK → addresses.id (SET NULL) | Địa chỉ đã chọn (có thể bị xóa sau) |
| coupon_id | BIGINT | FK → coupons.id (SET NULL) | |
| recipient_name, recipient_phone | VARCHAR | NN | Snapshot người nhận |
| shipping_address | VARCHAR(500) | NN | Snapshot địa chỉ đầy đủ |
| subtotal | DECIMAL(15,2) | NN | Tạm tính (Backend tính) |
| discount_amount | DECIMAL(15,2) | NN | |
| shipping_fee | DECIMAL(15,2) | NN | |
| total_amount | DECIMAL(15,2) | NN | = subtotal − discount + shipping; CHECK mọi khoản ≥ 0 |
| payment_method | VARCHAR(20) | NN, CHECK IN ('COD') | Chỉ COD |
| payment_status | VARCHAR(20) | NN, CHECK IN ('UNPAID','PAID','CANCELLED') | |
| order_status | VARCHAR(20) | NN, CHECK IN 5 trạng thái, INDEX | |
| customer_note | VARCHAR(500) | | Ghi chú khách |
| admin_note | VARCHAR(500) | | Ghi chú nội bộ (không trả cho khách) |
| placed_at | DATETIME(6) | NN, INDEX | |
| completed_at, cancelled_at | DATETIME(6) | | |
| updated_at | DATETIME(6) | NN | |

### 3.14 `order_items` – Chi tiết đơn hàng
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| order_id | BIGINT | NN, FK → orders.id (CASCADE) | |
| product_id | BIGINT | FK → products.id (**SET NULL**) | Giữ dòng đơn khi sản phẩm bị xóa |
| product_name, product_sku | VARCHAR | NN | Snapshot |
| thumbnail_url | VARCHAR(500) | | Snapshot ảnh |
| unit_price | DECIMAL(15,2) | NN, CHECK ≥ 0 | Giá tại thời điểm đặt |
| quantity | INT | NN, CHECK > 0 | |
| line_total | DECIMAL(15,2) | NN | unit_price × quantity |

### 3.15 `payments` – Thanh toán COD
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| order_id | BIGINT | NN, **UQ**, FK → orders.id (CASCADE) | 1-1 |
| method | VARCHAR(20) | NN, CHECK IN ('COD') | |
| amount | DECIMAL(15,2) | NN, CHECK ≥ 0 | Số tiền cần thu |
| status | VARCHAR(20) | NN, CHECK | UNPAID / PAID / CANCELLED |
| paid_at | DATETIME(6) | | Thời điểm thu tiền |
| note | VARCHAR(255) | | |
| created_at, updated_at | DATETIME(6) | NN | |

### 3.16 `order_status_histories` – Lịch sử trạng thái
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| order_id | BIGINT | NN, FK → orders.id (CASCADE) | |
| from_status | VARCHAR(20) | | NULL ở bước tạo đơn |
| to_status | VARCHAR(20) | NN | |
| note | VARCHAR(255) | | |
| changed_by | BIGINT | FK → users.id (SET NULL) | Ai thao tác |
| changed_at | DATETIME(6) | NN | |

### 3.17 `reviews` – Đánh giá
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | BIGINT | PK | |
| product_id | BIGINT | NN, FK → products.id (CASCADE) | |
| user_id | BIGINT | NN, FK → users.id (CASCADE) | |
| rating | TINYINT | NN, CHECK 1–5 | |
| comment | VARCHAR(1000) | | |
| is_visible | BOOLEAN | NN | Admin ẩn/hiện |
| created_at, updated_at | DATETIME(6) | NN | |
| UQ(product_id, user_id); INDEX(product_id, is_visible) | | | |

## 4. Quy tắc nghiệp vụ đảm bảo bởi DB + Backend

1. **Không bán vượt kho**: khi đặt hàng, Backend khóa ghi các dòng `products` bằng `SELECT … FOR UPDATE` (theo thứ tự id để tránh deadlock), kiểm tra rồi trừ kho trong cùng transaction; thêm lớp bảo vệ `CHECK (stock_quantity >= 0)` ở DB. Đã kiểm thử 2 đơn đặt đồng thời cho sản phẩm còn 1 chiếc → chỉ 1 đơn thành công.
2. **Hoàn kho đúng 1 lần**: hủy đơn khóa dòng `orders`, chỉ hủy được từ PENDING/CONFIRMED; CANCELLED là trạng thái kết thúc.
3. **Đếm lượt dùng mã giảm giá chính xác**: khóa dòng `coupons` khi đặt hàng; hủy đơn trả lại lượt.
4. **Tiền do Backend tính**: `subtotal`, `discount_amount`, `shipping_fee`, `total_amount` tính từ `products.final_price` và `coupons` trong DB.
5. **Doanh thu** = tổng `total_amount` của đơn `order_status = 'COMPLETED' AND payment_status = 'PAID'`.
6. **Đánh giá** chỉ được tạo khi tồn tại `order_items` của user cho sản phẩm thuộc đơn `COMPLETED`.
7. **Không xóa mất lịch sử**: sản phẩm đã có trong đơn hàng chỉ chuyển `is_active = FALSE`; thương hiệu/danh mục đang có sản phẩm, mã giảm giá đã dùng không cho xóa.

## 5. Dữ liệu mẫu (Flyway V2–V4)

- 2 vai trò; 5 thương hiệu (Apple, Samsung, Xiaomi, OPPO, Vivo); 3 danh mục (Điện thoại, Điện thoại cao cấp, Điện thoại tầm trung).
- 23 điện thoại thực tế (giá tham khảo thị trường Việt Nam), mỗi sản phẩm có ảnh, mô tả, giá, giá khuyến mãi (nếu có), tồn kho và bộ thông số kỹ thuật.
- 2 tài khoản demo (mật khẩu BCrypt), 1 địa chỉ, 4 mã giảm giá (1 mã hết hạn để kiểm thử).
