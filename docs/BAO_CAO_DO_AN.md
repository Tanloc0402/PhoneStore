# BÁO CÁO ĐỒ ÁN MÔN HỌC

## XÂY DỰNG WEBSITE BÁN ĐIỆN THOẠI PHONESTORE

*(Sinh viên điền: Họ tên, MSSV, Lớp, Giảng viên hướng dẫn, Học kỳ)*

---

## MỤC LỤC

- Chương 1. Tổng quan đề tài
- Chương 2. Cơ sở lý thuyết và công nghệ
- Chương 3. Phân tích và thiết kế hệ thống
- Chương 4. Cài đặt và kiểm thử
- Chương 5. Kết luận và hướng phát triển
- Phụ lục

---

## CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI

### 1.1 Lý do chọn đề tài

Điện thoại di động là mặt hàng có nhu cầu mua sắm trực tuyến cao. Một cửa hàng điện thoại vừa và nhỏ cần website để giới thiệu sản phẩm, nhận đơn và quản lý tồn kho, đơn hàng tập trung thay vì ghi chép thủ công. Đề tài cũng bao quát gần đủ các vấn đề kỹ thuật điển hình của một ứng dụng web: xác thực và phân quyền, thiết kế CSDL quan hệ, xử lý giao dịch và tranh chấp dữ liệu (tồn kho), REST API và giao diện SPA.

### 1.2 Mục tiêu

- Xây dựng website bán điện thoại hoàn chỉnh, chạy được trên máy cục bộ, dùng dữ liệu thật trong MySQL.
- Khách hàng: tìm kiếm, xem, mua điện thoại với hình thức **thanh toán khi nhận hàng (COD)**.
- Quản trị viên: quản lý sản phẩm, danh mục, thương hiệu, đơn hàng, khách hàng, mã giảm giá, đánh giá và xem thống kê.
- Đảm bảo các yêu cầu an toàn: mật khẩu băm BCrypt, JWT, phân quyền thật ở Backend, không tin giá từ Frontend, không bán vượt kho.

### 1.3 Phạm vi

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| 2 vai trò ADMIN, CUSTOMER | Nhân viên kho, nhân viên giao hàng |
| Thanh toán COD | Thanh toán online (VNPay, MoMo, thẻ) |
| Một kho hàng, phí ship cố định / miễn phí theo ngưỡng | Tính phí theo khoảng cách, tích hợp đơn vị vận chuyển |
| Chạy trên máy cục bộ (localhost) | Triển khai lên Internet, HTTPS |
| | Quên mật khẩu qua email |

### 1.4 Đối tượng sử dụng

- **Khách vãng lai:** xem, tìm kiếm sản phẩm, đăng ký, đăng nhập.
- **Khách hàng:** mua hàng, theo dõi đơn, đánh giá sản phẩm.
- **Quản trị viên:** vận hành cửa hàng.

### 1.5 Kết quả đạt được (tóm tắt)

- Backend Spring Boot với 16 controller, 12 service, 17 bảng dữ liệu, 4 migration Flyway, 23 điện thoại mẫu.
- Frontend React gồm 14 trang khách hàng (tính cả đăng nhập, đăng ký) và 12 trang quản trị.
- Kiểm thử (22/12/2026): 17 unit test, 104 ca kiểm thử API end-to-end (chạy trước khi reset database), 33 ca kiểm thử giao diện (sau khi reset), cùng các kiểm tra chỉ-đọc ở lần rà soát cuối – **tất cả PASS**. Chi tiết theo giai đoạn ở mục 4.4.

---

## CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ

### 2.1 Kiến trúc Client – Server và REST API

Hệ thống tách thành hai ứng dụng độc lập: Frontend (SPA chạy trên trình duyệt) và Backend (REST API). Hai phía trao đổi dữ liệu JSON qua HTTP. REST tổ chức tài nguyên theo URL (`/api/products/{id}`) và dùng phương thức HTTP để biểu diễn thao tác (GET đọc, POST tạo, PUT thay thế, PATCH cập nhật một phần, DELETE xóa), mã trạng thái HTTP để biểu diễn kết quả (200, 201, 400, 401, 403, 404, 409).

### 2.2 Spring Boot và hệ sinh thái Spring

- **Spring Boot 3.5** (Java 17): tự cấu hình, Tomcat nhúng, đóng gói thành một file JAR chạy được.
- **Spring Web MVC:** `@RestController`, ánh xạ request, chuyển đổi JSON (Jackson).
- **Spring Data JPA / Hibernate:** ánh xạ đối tượng – quan hệ (ORM), Repository sinh truy vấn, `Specification` cho truy vấn lọc động, `@Lock(PESSIMISTIC_WRITE)` cho khóa dòng.
- **Spring Security:** chuỗi filter xác thực, phân quyền theo URL và vai trò; ứng dụng chạy **stateless** (không dùng session).
- **Bean Validation:** `@NotBlank`, `@Email`, `@Size`, `@Pattern`… kiểm tra dữ liệu đầu vào.
- **Flyway:** quản lý phiên bản schema bằng các file SQL `V1__...sql`; Hibernate chỉ `validate` – không tự tạo/xóa bảng.

### 2.3 Xác thực bằng JWT và refresh token

- **JWT (JSON Web Token)** gồm header, payload (id người dùng, email, vai trò, thời hạn) và chữ ký HMAC-SHA512. Server kiểm tra chữ ký mà không cần lưu session.
- **Access token** sống ngắn (30 phút), Frontend chỉ giữ trong bộ nhớ JavaScript – tránh bị đánh cắp lâu dài qua XSS như khi lưu `localStorage`.
- **Refresh token** là chuỗi ngẫu nhiên 384 bit (48 byte, `SecureRandom`), gửi trong cookie `HttpOnly` (JavaScript không đọc được), `SameSite=Strict` (chống CSRF), `Path=/api/auth`. DB chỉ lưu **SHA-256** của token. Mỗi lần làm mới, token cũ bị thu hồi và cấp token mới (**rotation**).
- **BCrypt:** hàm băm mật khẩu có salt và hệ số chi phí, chống tấn công từ điển/bảng cầu vồng.

### 2.4 Giao dịch và kiểm soát đồng thời

Đặt hàng là một **transaction** (tính nguyên tử – hoặc tạo đơn, trừ kho, xóa giỏ đầy đủ, hoặc không làm gì). Để hai khách không cùng mua chiếc điện thoại cuối cùng, hệ thống dùng **khóa bi quan** `SELECT … FOR UPDATE` trên các dòng sản phẩm: transaction thứ hai phải chờ transaction thứ nhất commit rồi đọc lại tồn kho mới. Các dòng được khóa theo thứ tự id tăng dần để tránh deadlock. Ràng buộc `CHECK (stock_quantity >= 0)` ở DB là lớp bảo vệ cuối.

### 2.5 React và các thư viện Frontend

- **React 19** xây dựng giao diện bằng component và state; **Vite** là công cụ build/dev server.
- **React Router 7:** điều hướng phía client, route lồng nhau, route bảo vệ.
- **Context API:** chia sẻ trạng thái đăng nhập, giỏ hàng, thông báo toàn ứng dụng.
- **Axios:** gọi API; *interceptor* tự gắn `Authorization: Bearer` và tự gọi `/auth/refresh` khi gặp 401 (dùng chung một promise để tránh gọi trùng).
- **Code splitting:** `React.lazy` + `Suspense` tải các trang quản trị và Chart.js theo yêu cầu, khách hàng không phải tải mã của trang admin.
- **Bootstrap 5:** lưới responsive, component giao diện; **React Icons**; **Chart.js** vẽ biểu đồ doanh thu.

### 2.6 MySQL

Hệ quản trị CSDL quan hệ; engine **InnoDB** hỗ trợ transaction ACID, khóa dòng và khóa ngoại; charset **utf8mb4** lưu đầy đủ tiếng Việt.

---

## CHƯƠNG 3. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

### 3.1 Yêu cầu chức năng

**Khách hàng:** xem trang chủ (sản phẩm nổi bật, khuyến mãi, thương hiệu, mã giảm giá đang có); danh sách sản phẩm có tìm kiếm, lọc theo thương hiệu, danh mục, khoảng giá, còn hàng, đang giảm giá và sắp xếp, phân trang; chi tiết sản phẩm (ảnh, giá, thông số, đánh giá, sản phẩm liên quan); đăng ký, đăng nhập, đăng xuất; hồ sơ, đổi mật khẩu; giỏ hàng; sổ địa chỉ; đặt hàng COD với mã giảm giá; lịch sử, chi tiết, theo dõi trạng thái, hủy đơn; đánh giá sản phẩm đã mua.

**Quản trị viên:** dashboard (tổng sản phẩm, khách hàng, đơn theo trạng thái, doanh thu, biểu đồ doanh thu theo tháng, theo thương hiệu, sản phẩm bán chạy, tồn kho thấp, đơn mới); quản lý sản phẩm, danh mục, thương hiệu, đơn hàng, khách hàng, mã giảm giá, đánh giá.

### 3.2 Yêu cầu phi chức năng

| Nhóm | Yêu cầu |
|---|---|
| Bảo mật | Mật khẩu BCrypt; không trả `password_hash`; JWT; phân quyền ở Backend; không đăng ký ADMIN công khai; không trả stack trace; secret và mật khẩu DB qua biến môi trường |
| Toàn vẹn dữ liệu | Giá do Backend tính; không bán vượt kho; hoàn kho đúng một lần; snapshot giá trong đơn hàng |
| Khả dụng | Giao diện tiếng Việt, responsive (đã kiểm tra ở chiều rộng 390px), thông báo lỗi rõ ràng, trạng thái loading/empty |
| Bảo trì | Phân tầng Controller – Service – Repository; DTO tách khỏi Entity; migration có phiên bản |

### 3.3 Biểu đồ Use Case

Sơ đồ: `docs/diagrams/usecase.puml`. Đặc tả chi tiết: [USE_CASE.md](USE_CASE.md).

Tóm tắt: khách vãng lai có 7 use case công khai; khách hàng kế thừa và có thêm 10 use case mua hàng; quản trị viên có 12 use case quản trị.

### 3.4 Thiết kế cơ sở dữ liệu

Sơ đồ ERD: `docs/diagrams/erd.puml`. Chi tiết từng bảng: [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

CSDL gồm **17 bảng**: `roles`, `users`, `refresh_tokens`, `addresses`, `brands`, `categories`, `products`, `product_images`, `product_specifications`, `carts`, `cart_items`, `coupons`, `orders`, `order_items`, `payments`, `order_status_histories`, `reviews`.

Các quyết định thiết kế quan trọng:

1. `order_items` và `orders` lưu **snapshot** (tên, SKU, đơn giá, người nhận, địa chỉ) để đơn cũ không bị thay đổi khi sản phẩm/địa chỉ được sửa hoặc xóa.
2. `products.final_price` là **cột sinh** `COALESCE(sale_price, price)` có index, phục vụ lọc/sắp xếp theo giá bán thực tế.
3. Giỏ hàng **không lưu giá**, luôn lấy giá hiện tại.
4. `payments` quan hệ 1-1 với `orders`, tách riêng trạng thái thu tiền COD khỏi trạng thái giao hàng.
5. `order_status_histories` ghi lại ai chuyển trạng thái nào, lúc nào.
6. Các ràng buộc `CHECK` ở mức DB: giá > 0, giá KM ≤ giá gốc, tồn kho ≥ 0, rating 1–5, trạng thái thuộc tập hợp hợp lệ.

### 3.5 Kiến trúc hệ thống

Sơ đồ thành phần: `docs/diagrams/component.puml`; sơ đồ triển khai: `docs/diagrams/deployment.puml`.

**Backend** (package `com.phonestore`):

| Package | Vai trò |
|---|---|
| `config` | SecurityConfig, CORS, cấu hình ứng dụng, tác vụ định kỳ dọn refresh token hết hạn |
| `security` | JwtService, JwtAuthenticationFilter, xử lý 401/403 dạng JSON |
| `controller`, `controller/admin` | 8 controller công khai/khách hàng, 8 controller quản trị |
| `service` | Nghiệp vụ, transaction |
| `repository` | Spring Data JPA |
| `entity` | 17 entity + enum trạng thái |
| `dto`, `mapper` | Request/response, chuyển đổi Entity ↔ DTO (không lộ `password_hash`, `admin_note` cho khách) |
| `exception` | Ngoại lệ nghiệp vụ, `GlobalExceptionHandler` trả JSON lỗi thống nhất |

**Frontend** (`frontend/src`): `pages` (customer, admin, auth), `layouts`, `components` (common, customer, admin), `routes` (ProtectedRoute, AdminRoute, GuestRoute), `context`, `hooks`, `services`, `utils`.

### 3.6 Thiết kế xử lý các nghiệp vụ chính

**Đăng nhập và duy trì phiên** – sơ đồ `docs/diagrams/sequence-login.puml`.

![Biểu đồ tuần tự đăng nhập](diagrams/sequence-login.png)

*Hình 3.1 – Biểu đồ tuần tự: đăng nhập, gọi API và làm mới phiên*

**Đặt hàng COD** – sơ đồ hoạt động `docs/diagrams/activity-checkout.puml` và tuần tự `docs/diagrams/sequence-order.puml`. Các bước trong một transaction: kiểm tra địa chỉ → khóa sản phẩm → kiểm tra tồn kho, trạng thái bán → khóa và kiểm tra mã giảm giá → tính tiền → tạo đơn, chi tiết, thanh toán, lịch sử → trừ kho → xóa giỏ.

![Biểu đồ hoạt động đặt hàng COD](diagrams/activity-checkout.png)

*Hình 3.2 – Biểu đồ hoạt động: đặt hàng COD*

![Biểu đồ tuần tự đặt hàng](diagrams/sequence-order.png)

*Hình 3.3 – Biểu đồ tuần tự: đặt hàng COD, xử lý và hủy đơn*

**Công thức tính tiền:**

```
subtotal       = Σ (final_price × quantity)       -- giá lấy từ DB
discount       = PERCENT: min(subtotal × % , max_discount_amount)
                 FIXED  : min(discount_value, subtotal)
shipping_fee   = (subtotal − discount ≥ 2.000.000) ? 0 : 30.000
total_amount   = subtotal − discount + shipping_fee
```

**Vòng đời đơn hàng:**

```
PENDING ──> CONFIRMED ──> SHIPPING ──(đã thu tiền COD: PAID)──> COMPLETED
   └────────────┴──> CANCELLED (hoàn kho, trả lượt mã giảm giá)
```

Khách chỉ tự hủy khi PENDING; admin hủy được khi PENDING hoặc CONFIRMED. COMPLETED và CANCELLED là trạng thái cuối nên không thể hoàn kho hai lần. Doanh thu chỉ tính các đơn COMPLETED và PAID.

### 3.7 Thiết kế API

Toàn bộ endpoint, quyền truy cập và ví dụ request/response: [API_DOCUMENTATION.md](API_DOCUMENTATION.md). Quy ước phân quyền tại `SecurityConfig`:

| Đường dẫn | Quyền |
|---|---|
| `POST /api/auth/**`, `GET /api/products/**`, `/api/brands/**`, `/api/categories/**`, `/api/coupons/available`, `/uploads/**` | Công khai |
| `/api/cart/**`, `/api/orders/**`, `/api/addresses/**`, `/api/reviews/**` | CUSTOMER |
| `/api/admin/**` | ADMIN |
| Còn lại (`/api/users/me`…) | Đã đăng nhập |

### 3.8 Thiết kế giao diện

Màu chủ đạo xanh dương `#1a56db`, nền sáng, thẻ sản phẩm bo góc, giá khuyến mãi màu đỏ kèm giá gốc gạch ngang và nhãn % giảm. Trang quản trị dùng sidebar cố định, bảng dữ liệu có tìm kiếm, lọc, phân trang, modal xác nhận trước thao tác xóa/hủy.

---

## CHƯƠNG 4. CÀI ĐẶT VÀ KIỂM THỬ

### 4.1 Môi trường cài đặt

| Thành phần | Phiên bản đã dùng |
|---|---|
| Hệ điều hành | Windows 11 |
| JDK | Temurin 21 (biên dịch cho Java 17) |
| Maven | 3.10.0 |
| Node.js / npm | 25.9 / 11.12 |
| MySQL Server | 9.1.0 |
| Trình duyệt | Google Chrome |

Hướng dẫn chi tiết: [INSTALLATION_GUIDE.md](INSTALLATION_GUIDE.md).

### 4.2 Kết quả cài đặt – giao diện khách hàng

| Hình | Màn hình |
|---|---|
| ![Trang chủ](screenshots/01-trang-chu.png) | **Hình 4.1** – Trang chủ: banner, mã giảm giá đang có, thương hiệu, sản phẩm nổi bật và khuyến mãi |
| ![Danh sách](screenshots/02-danh-sach-san-pham.png) | **Hình 4.2** – Danh sách sản phẩm với bộ lọc |
| ![Tìm kiếm](screenshots/03-tim-kiem.png) | **Hình 4.3** – Kết quả tìm kiếm |
| ![Lọc](screenshots/04-loc-sap-xep.png) | **Hình 4.4** – Lọc theo thương hiệu và sắp xếp |
| ![Chi tiết](screenshots/05-chi-tiet-san-pham.png) | **Hình 4.5** – Chi tiết sản phẩm: ảnh, giá, thông số, đánh giá |
| ![Đăng ký](screenshots/06-dang-ky.png) | **Hình 4.6** – Đăng ký |
| ![Đăng nhập](screenshots/07-dang-nhap.png) | **Hình 4.7** – Đăng nhập |
| ![Giỏ hàng](screenshots/09-gio-hang.png) | **Hình 4.8** – Giỏ hàng |
| ![Thanh toán](screenshots/10-thanh-toan-cod.png) | **Hình 4.9** – Thanh toán COD: địa chỉ, mã giảm giá, tổng tiền do Backend tính |
| ![Thành công](screenshots/11-dat-hang-thanh-cong.png) | **Hình 4.10** – Đặt hàng thành công |
| ![Lịch sử](screenshots/12-lich-su-don-hang.png) | **Hình 4.11** – Lịch sử đơn hàng |
| ![Chi tiết đơn](screenshots/13-chi-tiet-don-hang.png) | **Hình 4.12** – Chi tiết đơn hàng, dòng thời gian trạng thái |
| ![Hồ sơ](screenshots/14-thong-tin-ca-nhan.png) | **Hình 4.13** – Thông tin cá nhân, đổi mật khẩu |
| ![Địa chỉ](screenshots/15-so-dia-chi.png) | **Hình 4.14** – Sổ địa chỉ |
| ![404](screenshots/08-trang-404.png) | **Hình 4.15** – Trang 404 |
| ![Mobile](screenshots/16-mobile-trang-chu.png) | **Hình 4.16** – Giao diện điện thoại (390px) |

### 4.3 Kết quả cài đặt – giao diện quản trị

| Hình | Màn hình |
|---|---|
| ![Dashboard](screenshots/20-admin-dashboard.png) | **Hình 4.17** – Dashboard |
| ![Sản phẩm](screenshots/21-admin-san-pham.png) | **Hình 4.18** – Quản lý sản phẩm |
| ![Thêm SP](screenshots/22-admin-them-san-pham.png) | **Hình 4.19** – Thêm sản phẩm (upload ảnh, thông số kỹ thuật) |
| ![Danh mục](screenshots/23-admin-danh-muc.png) | **Hình 4.20** – Quản lý danh mục |
| ![Thương hiệu](screenshots/24-admin-thuong-hieu.png) | **Hình 4.21** – Quản lý thương hiệu |
| ![Đơn hàng](screenshots/25-admin-don-hang.png) | **Hình 4.22** – Quản lý đơn hàng |
| ![Chi tiết đơn](screenshots/30-admin-chi-tiet-don.png) | **Hình 4.23** – Chi tiết đơn hàng (admin) |
| ![Đã xác nhận](screenshots/31-admin-don-da-xac-nhan.png) | **Hình 4.24** – Đơn sau khi admin xác nhận |
| ![Khách hàng](screenshots/26-admin-khach-hang.png) | **Hình 4.25** – Quản lý khách hàng |
| ![Mã giảm giá](screenshots/27-admin-ma-giam-gia.png) | **Hình 4.26** – Quản lý mã giảm giá |
| ![Đánh giá](screenshots/28-admin-danh-gia.png) | **Hình 4.27** – Quản lý đánh giá |
| ![Thống kê](screenshots/29-admin-thong-ke.png) | **Hình 4.28** – Thống kê doanh thu |

*Tất cả ảnh được chụp tự động bằng script `tests/ui-smoke.mjs` trên hệ thống đang chạy thật.*

### 4.4 Kiểm thử

Chi tiết từng ca: [TEST_CASES.md](TEST_CASES.md).

Database được reset một lần (khoảng 01:12 ngày 22/12/2026) để xóa dữ liệu do kiểm thử API tạo ra, sau đó mới tạo dữ liệu demo. Kết quả được ghi tách theo giai đoạn:

| Giai đoạn | Loại | Số ca | Kết quả |
|---|---|---|---|
| A – Trước reset | Kiểm thử API end-to-end (server + MySQL thật, tạo/sửa/xóa dữ liệu test) | 104 | 104 PASS |
| A – Trước reset | Import `database/phonestore.sql` vào DB tạm + chạy Backend | – | Thành công |
| B – Sau reset + seed demo | Kiểm thử giao diện `ui-smoke` (Chrome), lần chạy cuối | 33 | 33 PASS |
| C – Rà soát cuối (không đổi dữ liệu demo) | Unit test Backend (JUnit 5) + `mvn clean package` | 17 | 17 PASS, BUILD SUCCESS |
| C | Build Frontend (`npm run build`) | – | Thành công, không còn cảnh báo kích thước chunk |
| C | Kiểm tra API chỉ đọc (`tests/readonly-check-api.mjs`) | 36 | 36 PASS |
| C | Kiểm tra giao diện chỉ đọc trên dev server và bản build production | 29 + 29 | 58 PASS |
| C | Cài đặt mới trên database trống (Flyway) và từ file SQL | 2 | Thành công |

Kết quả 104 ca API là của giai đoạn A; sau đó mã nguồn Backend chỉ thay đổi ở cấu hình khởi động (bỏ user mặc định của Spring), các ca phân quyền 401/403 đã được kiểm tra lại ở giai đoạn C.

Các ca quan trọng đã kiểm chứng:

- Đăng ký gửi kèm `role: ADMIN` vẫn chỉ tạo CUSTOMER; customer gọi API admin nhận 403.
- Gửi `totalAmount: 1000` khi đặt hàng bị bỏ qua, tổng tiền đúng 13.000.000đ do Backend tính.
- Hai đơn đặt **đồng thời** cho sản phẩm còn 1 chiếc: đúng 1 đơn thành công, tồn kho = 0, không âm.
- Hủy đơn hoàn kho và trả lượt mã giảm giá; hủy lần hai bị từ chối, tồn kho không tăng thêm.
- Không chuyển được PENDING → COMPLETED; không hoàn tất khi chưa thu tiền COD.
- Khách A không xem/hủy được đơn và không sửa được địa chỉ của khách B (404).
- Tài khoản bị khóa: access token đang dùng bị từ chối ngay (401 ACCOUNT_LOCKED).
- Tải lại trang vẫn giữ đăng nhập nhờ refresh cookie; không có link nội bộ chết; không có lỗi JavaScript.

### 4.5 Một số lỗi phát hiện và khắc phục

| Lỗi | Khắc phục |
|---|---|
| Hibernate validate báo sai kiểu cột `token_hash` (`CHAR` so với `VARCHAR`) | Khai báo `columnDefinition = "CHAR(64)"` trong entity |
| Link từ trang quản lý đánh giá tới sản phẩm đã ngừng bán bị 404 | Đổi sang trang sửa sản phẩm trong admin |
| Script kiểm thử tạo 2 sản phẩm trùng slug làm sai ca ADM-05 | Sửa script; xác nhận Backend trả 400 đúng |
| Bundle JavaScript 786 kB, cảnh báo > 500 kB khi build | Lazy-load 12 trang quản trị, chỉ nạp Chart.js ở trang có biểu đồ, tách chunk thư viện; bundle ứng dụng còn 97 kB |
| Log khởi động in "Using generated security password" (user mặc định của Spring, không dùng được vì HTTP Basic đã tắt) | Loại `UserDetailsServiceAutoConfiguration` |

---

## CHƯƠNG 5. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### 5.1 Kết quả đạt được

- Hoàn thành website bán điện thoại với đầy đủ chức năng khách hàng và quản trị theo yêu cầu, dữ liệu lưu trong MySQL, không dùng dữ liệu giả cho các nghiệp vụ có API.
- Thiết kế CSDL 17 bảng chuẩn hóa, có ràng buộc toàn vẹn ở mức DB, quản lý phiên bản bằng Flyway.
- Áp dụng các kỹ thuật bảo mật: BCrypt, JWT ngắn hạn trong bộ nhớ, refresh token HttpOnly có xoay vòng và lưu hash, phân quyền ở Backend, kiểm tra quyền sở hữu tài nguyên, xử lý lỗi không lộ stack trace, secret ngoài mã nguồn.
- Giải quyết bài toán đồng thời khi đặt hàng bằng transaction và khóa bi quan; đã kiểm chứng bằng kiểm thử đặt hàng song song.
- Có bộ kiểm thử tự động chạy lại được (154 ca, cộng 65 ca kiểm tra chỉ-đọc an toàn với dữ liệu demo) và tài liệu đầy đủ.

### 5.2 Hạn chế

1. Chưa có chức năng quên mật khẩu (chưa tích hợp dịch vụ gửi email).
2. Chỉ hỗ trợ COD; chưa tích hợp cổng thanh toán online và đơn vị vận chuyển.
3. Ảnh sản phẩm mẫu dùng URL công khai trên Internet; khi không có mạng giao diện hiển thị ảnh mặc định.
4. Kiểm thử API đầy đủ (104 ca) và kiểm thử giao diện `ui-smoke` có tạo dữ liệu test; vì vậy không chạy lại sau khi đã tạo dữ liệu demo. Dữ liệu demo hiện có 2 tài khoản "Khách Hàng UI" và 2 đơn hàng do `ui-smoke` tạo.
5. Unit test Backend chưa bao gồm test tích hợp Spring với CSDL; phần tích hợp được kiểm thử bằng script chạy trên server thật.
6. Flyway 11.7 cảnh báo chưa hỗ trợ chính thức MySQL 9.1 (vẫn hoạt động bình thường; MySQL 8.x không có cảnh báo này).
7. Sơ đồ Use Case, ERD, thành phần và triển khai mới có ở dạng mã PlantUML (`.puml`), chưa xuất ảnh vì máy phát triển không có Graphviz.
8. Phải truy cập bằng `localhost` (không dùng `127.0.0.1`) do cookie `SameSite=Strict`.

### 5.3 Hướng phát triển

- Quên mật khẩu / xác thực email; đăng nhập bằng Google.
- Thanh toán online (VNPay, MoMo), tích hợp API giao hàng (GHN, GHTK) để tính phí và theo dõi vận đơn.
- So sánh sản phẩm, danh sách yêu thích, biến thể (màu, dung lượng) với tồn kho riêng.
- CDN cho ảnh, bộ nhớ đệm cho danh mục sản phẩm.
- Test tích hợp với Testcontainers; CI tự động build và test.
- Đóng gói Docker Compose (MySQL + Backend + Frontend), triển khai HTTPS.

---

## PHỤ LỤC

### A. Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@phonestore.vn | Admin@123 |
| Khách hàng | customer@phonestore.vn | Customer@123 |
| Khách hàng (tạo bởi `tests/seed-demo-orders.mjs`) | binh.tran@phonestore.vn | Customer@123 |

### B. Mã giảm giá mẫu

| Mã | Điều kiện |
|---|---|
| WELCOME10 | Giảm 10% (tối đa 500.000đ), đơn từ 3.000.000đ |
| GIAM300K | Giảm 300.000đ, đơn từ 5.000.000đ |
| FLAGSHIP1TR | Giảm 1.000.000đ, đơn từ 20.000.000đ |
| HETHAN2023 | Đã hết hạn – dùng để kiểm thử từ chối mã |

### C. Kịch bản trình diễn khi bảo vệ (khoảng 10 phút)

1. **Khách vãng lai:** trang chủ → tìm "iphone" → lọc Samsung, giá 5–20 triệu, sắp xếp giá tăng → mở chi tiết sản phẩm.
2. Bấm "Thêm vào giỏ" khi chưa đăng nhập → chuyển sang đăng nhập.
3. **Đăng nhập** `customer@phonestore.vn` → thêm 2 sản phẩm → giỏ hàng, đổi số lượng (thử vượt tồn kho để thấy thông báo).
4. **Thanh toán:** chọn địa chỉ, nhập `WELCOME10` → xem giảm giá, phí ship do Backend tính → Đặt hàng → mã đơn.
5. Lịch sử đơn → chi tiết → (tùy chọn) hủy đơn PENDING.
6. Gõ `/admin` khi đang là customer → trang 403.
7. **Đăng nhập admin** → Dashboard (doanh thu, biểu đồ, bán chạy, tồn kho thấp).
8. Mở đơn vừa đặt → Xác nhận → Đang giao → Đã thu tiền COD → Hoàn tất; chỉ ra tồn kho đã bị trừ ngay từ lúc đặt hàng và doanh thu Dashboard chỉ tăng khi đơn Hoàn tất + Đã thanh toán.
9. Thêm sản phẩm mới có upload ảnh, thông số → xem ở trang khách.
10. Khóa tài khoản khách → khách bị đăng xuất khi thao tác tiếp.
11. (Tùy chọn) Chạy `node tests\readonly-check-api.mjs` (36 ca, không thay đổi dữ liệu). **Không** chạy `api-e2e.mjs` trên DB demo vì script này tạo thêm tài khoản, sản phẩm, đơn hàng test.
