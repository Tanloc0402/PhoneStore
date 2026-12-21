# Kịch bản và kết quả kiểm thử – PHONEStore

Tài liệu ghi **kết quả kiểm thử đã thực sự chạy** trên máy phát triển (Windows 11, Java 21, MySQL 9.1.0, Chrome). Không có kết quả nào được suy đoán. File kết quả gốc do script sinh ra: `tests/api-e2e-result.json`, `tests/ui-smoke-result.json` (không commit).

## 1. Tổng hợp theo giai đoạn

Database được **reset** một lần trong quá trình làm (khoảng 01:12 ngày 22/12/2026, giờ Việt Nam): xóa và tạo lại DB `phonestore` (lúc đó chỉ chứa dữ liệu test), Flyway nạp lại dữ liệu mẫu, sau đó chạy `tests/seed-demo-orders.mjs` để tạo đơn demo. Vì vậy kết quả được tách theo 3 giai đoạn:

### Giai đoạn A – Trước khi reset database

| Loại kiểm thử | Lệnh | Thời điểm | Kết quả | Ghi chú |
|---|---|---|---|---|
| Kiểm thử API end-to-end (server + MySQL thật) | `node tests/api-e2e.mjs` | 22/12/2026 01:04 | **104/104 PASS** | Chạy trên DB **cũ** (trước reset). Script tạo tài khoản, sản phẩm, đơn hàng test – đây là lý do phải reset DB trước khi tạo dữ liệu demo. Không chạy lại sau reset để không làm bẩn dữ liệu demo. |
| Kiểm tra file `database/phonestore.sql` | import vào DB tạm `phonestore_sqltest` | 22/12/2026 | Import OK, Flyway baseline v4, đăng nhập OK | DB tạm đã xóa sau khi kiểm tra |

### Giai đoạn B – Sau khi reset database và tạo dữ liệu demo

| Bước | Thời điểm | Kết quả |
|---|---|---|
| Khởi động Backend trên DB rỗng → Flyway áp dụng V1–V4 | 01:12 | 4 migration thành công |
| `node tests/seed-demo-orders.mjs` | 01:12:54 | Tạo khách `binh.tran@phonestore.vn`, 7 đơn (đủ 5 trạng thái), 3 đánh giá |
| `node tests/ui-smoke.mjs` (2 lần) | 01:13 và 01:15–01:17 | Lần chạy cuối: **33/33 PASS** (file `tests/ui-smoke-result.json`). Mỗi lần chạy tạo 1 khách "Khách Hàng UI" và 1 đơn OPPO A58 (đơn #8, #9), admin xác nhận đơn qua giao diện. 28 ảnh trong `docs/screenshots/` là của lần chạy cuối này. |

### Giai đoạn C – Rà soát cuối trước khi nộp (22/12/2026, khoảng 01:20–01:50)

Không chạy bất kỳ script nào làm thay đổi dữ liệu demo (không chạy `api-e2e`, `ui-smoke`, `seed-demo-orders`).

| Loại kiểm thử | Lệnh | Kết quả |
|---|---|---|
| Unit test Backend | `mvn -B clean package` | **17/17 PASS**, BUILD SUCCESS |
| Build Frontend (sau khi tách bundle) | `npm run build` | Thành công, **không còn cảnh báo** chunk > 500 kB |
| Kiểm tra API chỉ đọc | `node tests/readonly-check-api.mjs` | **36/36 PASS** – mọi endpoint GET Frontend dùng, phân quyền 401/403, không lộ mật khẩu / ghi chú nội bộ / stack trace |
| Kiểm tra giao diện chỉ đọc – dev server | `node tests/readonly-check-ui.mjs` | **29/29 PASS** |
| Kiểm tra giao diện chỉ đọc – bản build production (`vite preview`) | như trên | **29/29 PASS** – xác nhận code splitting hoạt động |
| Cài đặt trên database mới – cách 1 (Flyway) | DB + user MySQL mới theo đúng hướng dẫn, chạy Backend chỉ bằng biến môi trường, không có `.env` | 4 migration, 18 bảng (17 + lịch sử Flyway), 23 sản phẩm, đăng nhập 2 tài khoản demo OK, tiếng Việt lưu đúng UTF-8 |
| Cài đặt trên database mới – cách 2 (file SQL) | import bản sao `phonestore.sql` (đổi tên DB) rồi chạy Backend | 17 bảng, 23 sản phẩm, "Successfully baselined schema with version: 4", đăng nhập OK |

DB và user MySQL tạm dùng cho 2 lần thử cài đặt đã được xóa. Hai script `readonly-check-*` chỉ ghi thêm dòng `refresh_tokens` khi đăng nhập.

### Trạng thái dữ liệu demo hiện tại

5 người dùng (1 admin, 4 khách: `customer@`, `binh.tran@`, 2 tài khoản "Khách Hàng UI" do ui-smoke tạo), 23 sản phẩm, 9 đơn hàng: 3 COMPLETED/PAID (doanh thu 65.960.000đ), 2 SHIPPING, 2 CONFIRMED, 1 PENDING, 1 CANCELLED; 3 đánh giá. Toàn bộ đơn có ngày đặt 22/12/2026 nên biểu đồ doanh thu chỉ có cột tháng 12.

## 2. Unit test Backend (17)

| Lớp test | Số test | Nội dung |
|---|---|---|
| `entity/OrderStatusTest` | 4 | Luồng chuyển tiếp hợp lệ; chỉ hủy được trước khi giao (PENDING/CONFIRMED); không nhảy cóc / không quay lui; COMPLETED và CANCELLED không có trạng thái kế tiếp |
| `service/CouponServiceTest` | 4 | Giảm % bị giới hạn bởi mức giảm tối đa; giảm cố định không vượt tạm tính; từ chối khi chưa đạt giá trị đơn tối thiểu; từ chối mã hết hạn / ngừng hoạt động / hết lượt |
| `service/OrderPricingTest` | 3 | Tính phí ship khi dưới ngưỡng; miễn phí ship từ ngưỡng 2.000.000đ; áp mã giảm giá trước rồi mới xét phí ship |
| `util/SlugUtilTest` | 2 | Chuyển tiếng Việt có dấu thành slug; mã đơn hàng đúng định dạng |
| `security/JwtServiceTest` | 4 | Token chứa subject và role; token hết hạn bị từ chối; token bị sửa bị từ chối; hash BCrypt của tài khoản demo trong migration khớp mật khẩu ghi trong tài liệu |

## 3. Kiểm thử API end-to-end (104 ca – tất cả PASS) – giai đoạn A, trước reset

Điều kiện: Backend chạy tại `http://localhost:8080`, DB có dữ liệu mẫu Flyway. Script tự tạo tài khoản/sản phẩm test với tên ngẫu nhiên và dọn dẹp những gì xóa được ở cuối.

### 3.1 Xác thực & phân quyền
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| AUTH-01 | Đăng ký khách hàng mới | 201, trả accessToken | PASS |
| AUTH-02 | Kiểm tra vai trò tài khoản vừa đăng ký | role = CUSTOMER | PASS |
| AUTH-03 | Response đăng ký | Không có password / passwordHash | PASS |
| AUTH-04 | Header Set-Cookie | `ps_refresh` có HttpOnly | PASS |
| AUTH-05 | Gửi `role: "ADMIN"` khi đăng ký | Vẫn chỉ tạo CUSTOMER | PASS |
| AUTH-06 | Đăng ký trùng email | 409 | PASS |
| AUTH-07 | Mật khẩu yếu | 400 + fieldErrors.password | PASS |
| AUTH-08 | Đăng nhập sai mật khẩu | 401 | PASS |
| AUTH-09 | Đăng nhập customer demo | 200 | PASS |
| AUTH-10 | Đăng nhập admin demo | 200, role ADMIN | PASS |
| AUTH-11 | GET /users/me với JWT hợp lệ | 200, đúng email | PASS |
| AUTH-12 | Gọi API cần đăng nhập không có token | 401 | PASS |
| AUTH-13 | Token giả mạo | 401 TOKEN_INVALID | PASS |
| AUTH-14 | Customer gọi GET /admin/dashboard | 403 | PASS |
| AUTH-15 | Customer gọi POST /admin/products | 403 | PASS |
| AUTH-16 | Admin gọi /cart (chỉ CUSTOMER) | 403 | PASS |
| AUTH-17 | POST /auth/refresh với cookie | 200, access token mới | PASS |
| AUTH-18 | Dùng lại refresh token cũ sau xoay vòng | 401 | PASS |
| AUTH-19 | Đổi mật khẩu | 200 | PASS |
| AUTH-20 | Đăng nhập bằng mật khẩu mới | 200 | PASS |

### 3.2 Sản phẩm (khách hàng)
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| PROD-01 | Danh sách sản phẩm | ≥ 15 điện thoại | PASS |
| PROD-02 | Lọc thương hiệu Samsung | Chỉ Samsung | PASS |
| PROD-03 | Lọc danh mục cao cấp | Đúng danh mục | PASS |
| PROD-04 | Lọc giá 5–10 triệu | Mọi finalPrice trong khoảng | PASS |
| PROD-05 | Sắp xếp giá tăng dần | Thứ tự tăng | PASS |
| PROD-06 | Sắp xếp giá giảm dần | Thứ tự giảm | PASS |
| PROD-07 | Tìm kiếm "iphone" | Chỉ kết quả iPhone | PASS |
| PROD-08 | Phân trang page=1, size=5 | Đúng trang, đúng kích thước | PASS |
| PROD-09 | Lọc sản phẩm nổi bật | featured = true | PASS |
| PROD-10 | Chi tiết sản phẩm | Có thông số kỹ thuật, ảnh | PASS |
| PROD-11 | Sản phẩm không tồn tại | 404 | PASS |

### 3.3 Quản trị: thương hiệu, danh mục, sản phẩm
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| ADM-01 | Thêm thương hiệu | 201 | PASS |
| ADM-02 | Sửa thương hiệu | 200, dữ liệu mới | PASS |
| ADM-03 | Thêm danh mục | 201 | PASS |
| ADM-04 | Thêm sản phẩm có ảnh + thông số | 201 | PASS |
| ADM-05 | Giá khuyến mãi > giá gốc | 400 | PASS |
| ADM-06 | Trùng SKU | 409 | PASS |
| ADM-07 | Sửa giá, thông số | 200 | PASS |
| ADM-08 | Cập nhật tồn kho | 200, tồn kho mới | PASS |
| ADM-09 | Đánh dấu nổi bật | featured = true | PASS |
| ADM-10 | Ngừng kinh doanh sản phẩm | Trang khách trả 404 | PASS |
| ADM-11 | Xóa thương hiệu đang có sản phẩm | 409 | PASS |
| ADM-12 | Tìm sản phẩm theo SKU | Có kết quả | PASS |

### 3.4 Giỏ hàng, đặt hàng COD, tồn kho
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| ORD-01 | Thêm địa chỉ giao hàng | 201 | PASS |
| ORD-02 | Thêm sản phẩm vào giỏ | 200 | PASS |
| ORD-03 | Thêm vượt tồn kho | 400 | PASS |
| ORD-04 | Cập nhật số lượng | 200 | PASS |
| ORD-05 | Preview với WELCOME10, tạm tính 13.500.000đ | Giảm 500.000đ (chạm trần) | PASS |
| ORD-06 | Preview với mã hết hạn HETHAN2023 | Không áp dụng | PASS |
| ORD-07 | Đặt hàng COD | 201 | PASS |
| ORD-08 | Client gửi `totalAmount: 1000` | Bị bỏ qua, tổng = 13.000.000đ do Backend tính | PASS |
| ORD-09 | Trạng thái đơn mới | PENDING, COD, UNPAID, có bản ghi payment | PASS |
| ORD-10 | Tồn kho sau khi đặt 3 sản phẩm | Giảm đúng 3 | PASS |
| ORD-11 | Giỏ hàng sau đặt | Sản phẩm đã đặt bị xóa khỏi giỏ | PASS |
| ORD-12 | Đặt hàng khi giỏ trống | 400 | PASS |
| ORD-13 | Xem lịch sử đơn của mình | Có đơn vừa đặt | PASS |
| ORD-14 | Khách khác xem đơn | 404 | PASS |
| ORD-15 | Khách khác hủy đơn | 404 | PASS |
| ORD-16 | Khách khác sửa địa chỉ | 404 | PASS |
| ORD-17 | Khách hủy đơn PENDING | 200, CANCELLED | PASS |
| ORD-18 | Tồn kho sau khi hủy | Hoàn lại đúng số lượng | PASS |
| ORD-19 | Lượt dùng mã sau khi hủy | used_count giảm lại | PASS |
| ORD-20 | Hủy lần 2 | 400, tồn kho không tăng thêm | PASS |

### 3.5 Quy trình xử lý đơn của Admin
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| FLOW-01 | Đơn ≥ 2.000.000đ | Phí ship = 0 | PASS |
| FLOW-02 | Tìm đơn theo mã | Có kết quả | PASS |
| FLOW-03 | PENDING → COMPLETED | 400 (không nhảy cóc) | PASS |
| FLOW-04 | Xác nhận đơn | CONFIRMED | PASS |
| FLOW-05 | Khách hủy đơn đã xác nhận | 400 | PASS |
| FLOW-06 | Xác nhận thu tiền khi chưa giao | 400 | PASS |
| FLOW-07 | Chuyển SHIPPING | 200 | PASS |
| FLOW-08 | Hủy đơn đang giao | 400 | PASS |
| FLOW-09 | Hoàn tất khi chưa thu tiền | 400 | PASS |
| FLOW-10 | Xác nhận đã thu tiền COD | PAID, có paidAt | PASS |
| FLOW-11 | Hoàn tất đơn | COMPLETED | PASS |
| FLOW-12 | Hủy đơn đã hoàn tất | 400 | PASS |
| FLOW-13 | Ghi chú nội bộ admin | Không xuất hiện trong API của khách | PASS |

### 3.6 Đánh giá sản phẩm
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| REV-01 | Kiểm tra quyền đánh giá sau đơn COMPLETED | canReview = true | PASS |
| REV-02 | Tạo đánh giá 5 sao | 201 | PASS |
| REV-03 | Đánh giá lần 2 cùng sản phẩm | 409 | PASS |
| REV-04 | Sửa đánh giá của mình | 200 | PASS |
| REV-05 | Khách khác sửa đánh giá | 404 | PASS |
| REV-06 | Chưa mua mà đánh giá | 403 | PASS |
| REV-07 | Admin ẩn đánh giá | Không còn trong API công khai | PASS |
| REV-08 | Admin hiện lại | Xuất hiện lại | PASS |

### 3.7 Chống đặt vượt tồn kho khi đặt đồng thời
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| STK-01 | Hai khách cùng thêm sản phẩm chỉ còn 1 chiếc vào giỏ | Cả hai thêm được | PASS |
| STK-02 | Hai khách bấm đặt hàng **đồng thời** (Promise.all) | Đúng 1 đơn 201, 1 đơn 400 | PASS |
| STK-03 | Tồn kho sau đó | = 0, không âm | PASS |
| STK-04 | Hủy đơn thành công | Tồn kho về 1 | PASS |

### 3.8 Quản lý người dùng
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| USR-01 | Admin tự khóa mình | 400 | PASS |
| USR-02 | Khóa tài khoản khách | 200 | PASS |
| USR-03 | Access token của tài khoản bị khóa | 401 ACCOUNT_LOCKED ngay lập tức | PASS |
| USR-04 | Tài khoản bị khóa đăng nhập | 403 | PASS |
| USR-05 | Mở khóa | 200 | PASS |
| USR-06 | Xem chi tiết + lịch sử đơn của khách | 200 | PASS |

### 3.9 Mã giảm giá & Dashboard
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| CPN-01 | Tạo mã giảm cố định | 201 | PASS |
| CPN-02 | Giảm theo % > 100 | 400 | PASS |
| CPN-03 | Tắt mã | active = false | PASS |
| CPN-04 | Xóa mã chưa dùng | 200 | PASS |
| DASH-01 | Gọi dashboard | 200, có số liệu | PASS |
| DASH-02 | Doanh thu sau khi có đơn COMPLETED + PAID | > 0 | PASS |
| DASH-03 | Thống kê đơn theo trạng thái | Có dữ liệu | PASS |
| DASH-04 | Bán chạy, tồn kho thấp | Có danh sách | PASS |

### 3.10 Dọn dẹp
| ID | Kịch bản | Kết quả mong đợi | Thực tế |
|---|---|---|---|
| CLN-01 | Xóa sản phẩm đã có trong đơn | Chuyển ngừng kinh doanh, không xóa | PASS |
| CLN-02 | Xóa sản phẩm chưa có đơn | Xóa thật | PASS |

## 4. Kiểm thử giao diện (33 ca – tất cả PASS) – giai đoạn B, sau reset

Điều kiện: Backend `:8080`, Frontend `:5173`, Chrome headless qua `playwright-core`; khách hàng 1366×860, admin 1440×900, ca UI-19 dùng 390×844.

| ID | Kịch bản | Thực tế | Ảnh |
|---|---|---|---|
| UI-01 | Trang chủ hiển thị sản phẩm từ API | PASS | 01-trang-chu.png |
| UI-02 | Trang danh sách sản phẩm | PASS | 02-danh-sach-san-pham.png |
| UI-03 | Tìm "samsung" từ header | PASS | 03-tim-kiem.png |
| UI-04 | Lọc theo thương hiệu + sắp xếp | PASS | 04-loc-sap-xep.png |
| UI-05 | Chi tiết sản phẩm có thông số | PASS | 05-chi-tiet-san-pham.png |
| UI-06 | Chưa đăng nhập vào /cart → chuyển /login | PASS | |
| UI-07 | Trang 404 | PASS | 08-trang-404.png |
| UI-08 | Đăng ký qua giao diện → tự đăng nhập | PASS | 06-dang-ky.png |
| UI-09 | Đăng nhập customer | PASS | 07-dang-nhap.png |
| UI-10 | F5 vẫn giữ phiên (cookie HttpOnly) | PASS | |
| UI-11 | Thêm vào giỏ → số lượng trên header cập nhật | PASS | |
| UI-12 | Trang giỏ hàng | PASS | 09-gio-hang.png |
| UI-13 | Trang thanh toán có địa chỉ + tổng tiền từ Backend | PASS | 10-thanh-toan-cod.png |
| UI-14 | Đặt hàng COD thành công | PASS | 11-dat-hang-thanh-cong.png |
| UI-15 | Lịch sử mua hàng có đơn vừa đặt | PASS | 12-lich-su-don-hang.png |
| UI-16 | Chi tiết đơn có nút hủy (PENDING) | PASS | 13-chi-tiet-don-hang.png |
| UI-17 | Sổ địa chỉ | PASS | 15-so-dia-chi.png (14-thong-tin-ca-nhan.png) |
| UI-18 | Customer vào /admin → trang 403 | PASS | |
| UI-19 | Mobile 390px không tràn ngang | PASS | 16-mobile-trang-chu.png |
| UI-20 | Đăng nhập admin → vào /admin | PASS | |
| UI-A01..A10 | 10 trang admin hiển thị: dashboard, sản phẩm, thêm sản phẩm, danh mục, thương hiệu, đơn hàng, khách hàng, mã giảm giá, đánh giá, thống kê | PASS (10/10) | 20…29-admin-*.png |
| UI-21 | Admin xác nhận đơn qua giao diện | PASS | 30-admin-chi-tiet-don.png, 31-admin-don-da-xac-nhan.png |
| UI-22 | Kiểm tra toàn bộ link nội bộ thu thập được (72 link) | Không có link chết – PASS | |
| UI-23 | Không có lỗi JavaScript (pageerror) trong toàn bộ phiên | PASS | |

## 5. Lỗi phát hiện trong quá trình kiểm thử và cách xử lý

| Lỗi | Nguyên nhân | Xử lý |
|---|---|---|
| Backend không khởi động: Hibernate validate sai kiểu `token_hash` | DB dùng `CHAR(64)`, entity mặc định `VARCHAR` | Khai báo `columnDefinition = "CHAR(64)"` |
| ADM-05 trả 409 thay vì 400 (lần chạy đầu) | Lỗi của script test: tạo 2 sản phẩm trùng tên → trùng slug | Sửa script dùng tên riêng; kiểm tra Backend trả 400 đúng |
| UI-22 báo link chết | Trang Admin › Đánh giá link sang trang khách của sản phẩm đã ngừng bán (404) | Đổi link sang trang sửa sản phẩm trong admin |
| Ảnh chụp toàn trang thiếu ảnh / header lặp | Ảnh lazy-load chưa tải, header sticky | Script cuộn trang trước khi chụp, đặt header static khi chụp |
| *(Rà soát cuối)* Cảnh báo bundle JS 786 kB > 500 kB | Toàn bộ trang admin và Chart.js nằm chung bundle với trang khách | Lazy-load 12 trang admin (`React.lazy` + `Suspense` trong AdminLayout), Chart.js chỉ nạp ở Dashboard/Thống kê, tách chunk thư viện. Bundle ứng dụng còn 97 kB, hết cảnh báo; kiểm tra lại 29/29 trên bản production |
| *(Rà soát cuối)* Log khởi động in "Using generated security password" | Spring Boot tự tạo user trong bộ nhớ vì ứng dụng không khai báo `UserDetailsService` | Đã xác nhận user này **không dùng được** (HTTP Basic/form login tắt → 401). Loại `UserDetailsServiceAutoConfiguration` để log sạch |

## 6. Kiểm thử thủ công đề xuất khi bảo vệ

| ID | Bước | Kết quả mong đợi |
|---|---|---|
| M-01 | Mở 2 trình duyệt, đăng nhập 2 khách, cùng đặt sản phẩm còn 1 chiếc | Chỉ 1 đơn thành công |
| M-02 | Dùng DevTools sửa request POST /orders thêm `"totalAmount": 1000` | Đơn vẫn tính đúng tổng |
| M-03 | Đăng nhập customer, gõ thẳng `/admin` | Chuyển sang trang 403; gọi API admin bằng Postman → 403 |
| M-04 | Admin khóa tài khoản khách đang đăng nhập | Khách bị đăng xuất ở lần gọi API kế tiếp |
| M-05 | Hủy đơn, xem tồn kho trong Admin | Tồn kho hoàn lại đúng 1 lần |
