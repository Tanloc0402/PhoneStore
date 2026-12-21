# Tài liệu REST API – PHONEStore

- Base URL: `http://localhost:8080/api`
- Định dạng: JSON (UTF-8). Thời gian dạng ISO `yyyy-MM-ddTHH:mm:ss` (giờ Việt Nam). Tiền: số VND.
- Xác thực: header `Authorization: Bearer <accessToken>`.
- Refresh token: cookie `ps_refresh` (HttpOnly, SameSite=Strict, Path=/api/auth) do server đặt khi đăng nhập/đăng ký.
- Phân trang: tham số `page` (bắt đầu từ 0) và `size` (tối đa 100). Kết quả dạng `PageResponse`.

Ký hiệu quyền: **Public** – không cần đăng nhập; **Auth** – mọi tài khoản đã đăng nhập; **CUSTOMER**; **ADMIN**. Quyền được kiểm tra ở Backend bởi Spring Security (`SecurityConfig`), không phụ thuộc Frontend.

## 0. Định dạng chung

### PageResponse

```json
{ "content": [ ... ], "page": 0, "size": 12, "totalElements": 23, "totalPages": 2, "first": true, "last": false }
```

### Lỗi (ErrorResponse)

```json
{
  "timestamp": "2026-12-22T01:04:00.40",
  "status": 400,
  "error": "Bad Request",
  "code": "VALIDATION_ERROR",
  "message": "Dữ liệu không hợp lệ",
  "path": "/api/auth/register",
  "fieldErrors": { "password": "Mật khẩu phải từ 8 đến 64 ký tự" }
}
```

| HTTP | Khi nào |
|---|---|
| 400 | Dữ liệu sai / vi phạm quy tắc nghiệp vụ (hết hàng, chuyển trạng thái sai…) |
| 401 | Chưa đăng nhập; `code`: `TOKEN_EXPIRED`, `TOKEN_INVALID`, `ACCOUNT_LOCKED`, `UNAUTHORIZED` |
| 403 | Đăng nhập nhưng không đủ quyền (CUSTOMER gọi API admin), tài khoản bị khóa khi đăng nhập |
| 404 | Không tìm thấy (kể cả khi truy cập tài nguyên của người khác – không lộ sự tồn tại) |
| 409 | Trùng dữ liệu (email, SKU, mã giảm giá…) hoặc không thể xóa do ràng buộc |
| 500 | Lỗi hệ thống – chỉ trả thông báo chung, **không trả stack trace** |

Trường `code` và `fieldErrors` chỉ xuất hiện khi có giá trị (ví dụ lỗi 404 thông thường chỉ có `timestamp, status, error, message, path`).

---

## 1. Xác thực – `/api/auth`

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | Public | Đăng ký (luôn tạo CUSTOMER, bỏ qua mọi trường role) |
| POST | `/auth/login` | Public | Đăng nhập |
| POST | `/auth/refresh` | Public (cookie) | Đổi refresh token lấy access token mới (xoay vòng refresh token) |
| POST | `/auth/logout` | Public (cookie) | Thu hồi refresh token, xóa cookie |

**POST /auth/register**

```json
{ "fullName": "Nguyễn Văn A", "email": "a@example.com", "phone": "0901234567", "password": "Matkhau123" }
```

Ràng buộc: email hợp lệ & chưa dùng; SĐT `^0\d{9,10}$` & chưa dùng; mật khẩu 8–64 ký tự, có chữ và số.

Response `201` (+ header `Set-Cookie: ps_refresh=...; HttpOnly; SameSite=Strict`):

```json
{
  "accessToken": "eyJhbGciOiJIUzUxMiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 1800,
  "user": { "id": 3, "fullName": "Nguyễn Văn A", "email": "a@example.com", "phone": "0901234567",
            "avatarUrl": null, "role": "CUSTOMER", "active": true, "createdAt": "2026-12-22T01:00:00" }
}
```

**POST /auth/login** – body `{ "email": "...", "password": "..." }` → `200` như trên. Sai thông tin → `401`; tài khoản bị khóa → `403`.

**POST /auth/refresh** – không cần body, trình duyệt tự gửi cookie → `200` AuthResponse + cookie mới. Cookie cũ/đã dùng/hết hạn → `401`.

**POST /auth/logout** – thu hồi refresh token trong DB, trả `200 { "message": "Đã đăng xuất" }` và cookie `ps_refresh` với `Max-Age=0`.

## 2. Tài khoản cá nhân – `/api/users/me` (Auth)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/users/me` | Thông tin người dùng hiện tại (không có password_hash) |
| PUT | `/users/me` | Cập nhật `fullName`, `phone`, `avatarUrl` (không đổi được email/role) |
| PUT | `/users/me/password` | Đổi mật khẩu `{ "currentPassword", "newPassword" }`; thu hồi mọi refresh token |

## 3. Danh mục, thương hiệu, mã giảm giá công khai (Public)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/brands` | Thương hiệu đang hoạt động |
| GET | `/categories` | Danh mục đang hoạt động |
| GET | `/coupons/available` | Mã giảm giá đang áp dụng được |

## 4. Sản phẩm – `/api/products` (Public)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/products` | Tìm kiếm / lọc / sắp xếp / phân trang |
| GET | `/products/{id}` | Chi tiết theo id |
| GET | `/products/slug/{slug}` | Chi tiết theo slug |
| GET | `/products/{id}/related?limit=4` | Sản phẩm cùng danh mục |
| GET | `/products/{id}/reviews?page=&size=` | `{ averageRating, reviewCount, distribution, reviews }` – chỉ gồm đánh giá đang hiển thị |

Tham số `GET /products`: `keyword` (tên, SKU, thương hiệu), `brandId`, `categoryId`, `minPrice`, `maxPrice`, `featured`, `onSale`, `inStock`, `sort` (`price_asc`, `price_desc`, `name_asc`, `featured`, `oldest`; mặc định: mới nhất), `page`, `size` (mặc định 12). Chỉ trả sản phẩm đang bán thuộc thương hiệu & danh mục đang hoạt động.

Ví dụ: `GET /api/products?brandId=2&minPrice=5000000&maxPrice=20000000&sort=price_asc`

```json
{
  "content": [{
    "id": 10, "name": "Samsung Galaxy A35 5G 8GB/128GB", "slug": "samsung-galaxy-a35-5g-128gb", "sku": "SS-A35-128",
    "price": 8290000.00, "salePrice": 7490000.00, "finalPrice": 7490000.00, "discountPercent": 10,
    "stockQuantity": 35, "thumbnailUrl": "https://...", "featured": false, "active": true,
    "brandId": 2, "brandName": "Samsung", "categoryId": 3, "categoryName": "Điện thoại tầm trung"
  }],
  "page": 0, "size": 12, "totalElements": 3, "totalPages": 1, "first": true, "last": true
}
```

Chi tiết (`ProductDetailResponse`) có thêm: `description`, `brand`, `category`, `images[]`, `specifications[] {name, value}`, `averageRating`, `reviewCount`.

## 5. Giỏ hàng – `/api/cart` (CUSTOMER)

| Method | Endpoint | Body | Mô tả |
|---|---|---|---|
| GET | `/cart` | – | Xem giỏ (giá luôn lấy từ DB tại thời điểm xem) |
| POST | `/cart/items` | `{ "productId": 1, "quantity": 2 }` | Thêm (cộng dồn nếu đã có); kiểm tra tồn kho |
| PUT | `/cart/items/{itemId}` | `{ "quantity": 3 }` | Cập nhật số lượng (1–99, ≤ tồn kho) |
| DELETE | `/cart/items/{itemId}` | – | Xóa 1 sản phẩm |
| DELETE | `/cart` | – | Xóa toàn bộ giỏ |

Response `CartResponse`:

```json
{
  "items": [{ "id": 5, "productId": 1, "productName": "iPhone 15 Pro Max 256GB", "productSlug": "iphone-15-pro-max-256gb",
              "brandName": "Apple", "thumbnailUrl": "...", "originalPrice": 34990000, "unitPrice": 29990000,
              "quantity": 1, "lineTotal": 29990000, "stockQuantity": 25, "available": true, "warning": null }],
  "totalQuantity": 1, "subtotal": 29990000, "allAvailable": true
}
```

## 6. Địa chỉ – `/api/addresses` (CUSTOMER)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/addresses` | Danh sách địa chỉ (mặc định đứng đầu); mỗi phần tử có thêm `fullAddress` ghép sẵn |
| POST | `/addresses` | Thêm `{ recipientName, phone, province, district, ward, streetAddress, isDefault }` (tối đa 10; địa chỉ đầu tiên tự là mặc định) |
| PUT | `/addresses/{id}` | Sửa |
| PATCH | `/addresses/{id}/default` | Đặt làm mặc định |
| DELETE | `/addresses/{id}` | Xóa (đơn cũ vẫn giữ bản sao địa chỉ) |

## 7. Đơn hàng – `/api/orders` (CUSTOMER)

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/orders/preview` | Backend tính tạm tính, giảm giá, phí ship, tổng tiền |
| POST | `/orders` | Đặt hàng COD |
| GET | `/orders?status=&page=&size=` | Đơn của tôi |
| GET | `/orders/{id}` | Chi tiết đơn của tôi (đơn người khác → 404) |
| PATCH | `/orders/{id}/cancel` | Hủy đơn khi còn `PENDING`, body tùy chọn `{ "reason": "..." }` |

**POST /orders/preview** – `{ "couponCode": "WELCOME10", "cartItemIds": null }` →

```json
{ "items": [...], "totalQuantity": 3, "subtotal": 13500000, "discountAmount": 500000, "shippingFee": 0,
  "totalAmount": 13000000, "couponCode": "WELCOME10", "couponApplied": true,
  "couponMessage": "Áp dụng mã giảm giá thành công", "freeShippingThreshold": 2000000 }
```

**POST /orders** – Frontend **chỉ** gửi:

```json
{ "addressId": 7, "couponCode": "WELCOME10", "customerNote": "Giao giờ hành chính", "cartItemIds": null }
```

Mọi trường tiền (nếu client cố gửi `totalAmount`…) đều bị bỏ qua. Quy trình trong 1 transaction: khóa ghi các dòng sản phẩm (`SELECT … FOR UPDATE`) → kiểm tra tồn kho → khóa & kiểm tra mã giảm giá → tính tiền → tạo `orders`, `order_items`, `payments` (COD/UNPAID), lịch sử trạng thái → trừ kho → xóa sản phẩm khỏi giỏ. Response `201` `OrderResponse`:

```json
{
  "id": 12, "orderCode": "PS261222-J56AJ3", "recipientName": "Nguyễn Văn An", "recipientPhone": "0900000002",
  "shippingAddress": "12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
  "subtotal": 29990000, "discountAmount": 1000000, "shippingFee": 0, "totalAmount": 28990000,
  "couponCode": "FLAGSHIP1TR", "paymentMethod": "COD", "paymentStatus": "UNPAID", "orderStatus": "PENDING",
  "cancellable": true, "totalQuantity": 1, "placedAt": "2026-12-22T01:13:00",
  "items": [{ "productName": "iPhone 15 Pro Max 256GB", "productSku": "APL-IP15PM-256", "unitPrice": 29990000, "quantity": 1, "lineTotal": 29990000 }],
  "payment": { "method": "COD", "amount": 28990000, "status": "UNPAID", "paidAt": null },
  "histories": [{ "fromStatus": null, "toStatus": "PENDING", "note": "Khách hàng đặt hàng", "changedBy": "Nguyễn Văn An" }]
}
```

Phí giao hàng: 30.000đ, **miễn phí** khi (tạm tính − giảm giá) ≥ 2.000.000đ (cấu hình `app.order.*`).

## 8. Đánh giá – `/api/reviews` (CUSTOMER)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/reviews/eligibility?productId=` | `{ purchased, canReview, myReview, message }` – chỉ được đánh giá khi đã mua trong đơn COMPLETED |
| POST | `/reviews` | `{ "productId", "rating": 1..5, "comment" }`; chưa mua → 403; đã đánh giá → 409 |
| PUT | `/reviews/{id}` | Sửa đánh giá của chính mình |

## 9. Quản trị – `/api/admin/**` (ADMIN)

### 9.1 Dashboard
| GET | `/admin/dashboard?year=2026` | Tổng sản phẩm, khách hàng, đơn theo trạng thái, doanh thu (chỉ đơn COMPLETED + PAID), doanh thu 12 tháng, theo thương hiệu, bán chạy, tồn kho thấp (≤ 5), đơn mới |
|---|---|---|

### 9.2 Sản phẩm `/admin/products`
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/admin/products` | Lọc như trang khách + `active`, `sort=stock_asc` |
| GET | `/admin/products/{id}` | Chi tiết (kể cả đang ngừng bán) |
| POST | `/admin/products` | Thêm |
| PUT | `/admin/products/{id}` | Sửa (thay toàn bộ ảnh & thông số) |
| PATCH | `/admin/products/{id}/stock` | `{ "stockQuantity": 10 }` |
| PATCH | `/admin/products/{id}/featured` | `{ "value": true }` |
| PATCH | `/admin/products/{id}/active` | `{ "value": false }` – ngừng / mở bán |
| DELETE | `/admin/products/{id}` | Xóa; nếu đã có trong đơn hàng → chuyển ngừng kinh doanh |
| POST | `/admin/products/upload-image` | `multipart/form-data` trường `file` (JPG/PNG/WEBP/GIF ≤ 5MB, kiểm tra magic bytes) → `{ url }` |

Body thêm/sửa sản phẩm:

```json
{
  "brandId": 1, "categoryId": 2, "name": "iPhone 16 128GB", "slug": "", "sku": "APL-IP16-128",
  "shortDescription": "...", "description": "...", "price": 22990000, "salePrice": 21990000, "stockQuantity": 20,
  "thumbnailUrl": null, "featured": true, "active": true,
  "imageUrls": ["https://..."], "specifications": [{ "name": "Chip", "value": "Apple A18" }]
}
```

### 9.3 Thương hiệu `/admin/brands`, Danh mục `/admin/categories`, Mã giảm giá `/admin/coupons`
Cùng mẫu:

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/admin/{resource}?keyword=&active=&page=&size=` | Tìm kiếm, lọc, phân trang |
| GET | `/admin/{resource}/{id}` | Chi tiết |
| POST | `/admin/{resource}` | Thêm |
| PUT | `/admin/{resource}/{id}` | Sửa |
| PATCH | `/admin/{resource}/{id}/active` | Bật/tắt `{ "value": true }` |
| DELETE | `/admin/{resource}/{id}` | Xóa (thương hiệu/danh mục đang có sản phẩm, mã đã dùng → 409) |

Body thương hiệu: `{ name, slug, logoUrl, description, active }`; danh mục: `{ name, slug, description, active }`; mã giảm giá:

```json
{ "code": "SALE10", "description": "Giảm 10%", "discountType": "PERCENT", "discountValue": 10, "maxDiscountAmount": 500000,
  "minOrderValue": 3000000, "usageLimit": 100, "startDate": "2026-01-01T00:00:00", "endDate": "2026-12-31T23:59:59", "active": true }
```

### 9.4 Đơn hàng `/admin/orders`
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/admin/orders?keyword=&status=&paymentStatus=` | keyword: mã đơn, tên/SĐT người nhận, email |
| GET | `/admin/orders/{id}` | Chi tiết + `nextStatuses` hợp lệ + ghi chú nội bộ |
| PATCH | `/admin/orders/{id}/status` | `{ "status": "CONFIRMED", "note": "..." }` |
| PATCH | `/admin/orders/{id}/payment` | `{ "status": "PAID" }` – xác nhận thu tiền COD (chỉ khi SHIPPING) |
| PATCH | `/admin/orders/{id}/note` | `{ "adminNote": "..." }` |

Quy tắc chuyển trạng thái:

```
PENDING ──> CONFIRMED ──> SHIPPING ──> COMPLETED
   │            │
   └────────────┴──────> CANCELLED
```

- `COMPLETED` yêu cầu đã thu tiền COD (`paymentStatus = PAID`).
- Hủy chỉ từ `PENDING`/`CONFIRMED`; hủy sẽ hoàn kho, trả lượt mã giảm giá, đặt thanh toán `CANCELLED`. `COMPLETED` và `CANCELLED` là trạng thái kết thúc nên kho chỉ hoàn **một lần**.
- Khách hàng chỉ tự hủy được khi `PENDING`.

### 9.5 Người dùng `/admin/users`
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/admin/users?keyword=&role=CUSTOMER&active=` | Danh sách |
| GET | `/admin/users/{id}` | Thông tin + số đơn, tổng chi tiêu, số địa chỉ |
| GET | `/admin/users/{id}/orders` | Lịch sử đơn hàng |
| PATCH | `/admin/users/{id}/active` | Khóa `{ "value": false }` / mở khóa. Không khóa được chính mình hoặc tài khoản ADMIN. Khóa → thu hồi refresh token, access token bị từ chối ngay (401 `ACCOUNT_LOCKED`). |

### 9.6 Đánh giá `/admin/reviews`
| GET | `/admin/reviews?keyword=&visible=&rating=` | Danh sách |
|---|---|---|
| PATCH | `/admin/reviews/{id}/visible` | Ẩn/hiện `{ "value": false }` |

## 10. File tĩnh

`GET /uploads/products/{file}` – ảnh sản phẩm admin đã tải lên (Public).
