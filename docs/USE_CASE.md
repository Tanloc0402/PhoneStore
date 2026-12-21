# Đặc tả Use Case – PHONEStore

Sơ đồ: [diagrams/usecase.puml](diagrams/usecase.puml)

## 1. Tác nhân

| Tác nhân | Mô tả |
|---|---|
| Khách vãng lai | Người chưa đăng nhập; xem, tìm kiếm sản phẩm, đăng ký, đăng nhập. |
| Khách hàng (CUSTOMER) | Đã đăng nhập; kế thừa quyền của khách vãng lai, mua hàng COD, quản lý đơn, địa chỉ, đánh giá. |
| Quản trị viên (ADMIN) | Quản lý toàn bộ dữ liệu cửa hàng. Tài khoản ADMIN **không** tạo được qua đăng ký công khai. |

## 2. Danh sách Use Case

| Mã | Tên | Tác nhân | API chính |
|---|---|---|---|
| UC01 | Xem trang chủ | Tất cả | GET /products?featured, /products?onSale, /brands, /coupons/available |
| UC02 | Xem danh sách sản phẩm | Tất cả | GET /products |
| UC03 | Tìm kiếm / lọc / sắp xếp | Tất cả | GET /products?keyword&brandId&categoryId&minPrice&maxPrice&sort |
| UC04 | Xem chi tiết sản phẩm | Tất cả | GET /products/slug/{slug}, /products/{id}/related |
| UC05 | Xem đánh giá | Tất cả | GET /products/{id}/reviews |
| UC06 | Đăng ký | Khách vãng lai | POST /auth/register |
| UC07 | Đăng nhập | Khách vãng lai | POST /auth/login |
| UC08 | Đăng xuất | Khách hàng, Admin | POST /auth/logout |
| UC09 | Quản lý thông tin cá nhân | Khách hàng | GET/PUT /users/me |
| UC10 | Đổi mật khẩu | Khách hàng | PUT /users/me/password |
| UC11 | Quản lý giỏ hàng | Khách hàng | /cart, /cart/items |
| UC12 | Quản lý địa chỉ | Khách hàng | /addresses |
| UC13 | Đặt hàng COD | Khách hàng | POST /orders/preview, POST /orders |
| UC14 | Áp dụng mã giảm giá | Khách hàng | POST /orders/preview |
| UC15 | Xem lịch sử / chi tiết đơn | Khách hàng | GET /orders, /orders/{id} |
| UC16 | Hủy đơn | Khách hàng | PATCH /orders/{id}/cancel |
| UC17 | Đánh giá sản phẩm | Khách hàng | /reviews |
| UA01 | Dashboard, thống kê | Admin | GET /admin/dashboard |
| UA02–04 | Quản lý sản phẩm, ảnh, tồn kho | Admin | /admin/products/** |
| UA05 | Quản lý danh mục | Admin | /admin/categories/** |
| UA06 | Quản lý thương hiệu | Admin | /admin/brands/** |
| UA07–09 | Quản lý đơn hàng, trạng thái, thu tiền COD | Admin | /admin/orders/** |
| UA10 | Quản lý khách hàng | Admin | /admin/users/** |
| UA11 | Quản lý mã giảm giá | Admin | /admin/coupons/** |
| UA12 | Quản lý đánh giá | Admin | /admin/reviews/** |

## 3. Đặc tả chi tiết các Use Case chính

### UC06 – Đăng ký
| Mục | Nội dung |
|---|---|
| Tác nhân | Khách vãng lai |
| Tiền điều kiện | Chưa đăng nhập |
| Luồng chính | 1. Mở /register. 2. Nhập họ tên, email, SĐT, mật khẩu, xác nhận mật khẩu. 3. Frontend kiểm tra định dạng. 4. Backend kiểm tra lại (Bean Validation), kiểm tra trùng email/SĐT. 5. Lưu user vai trò CUSTOMER với mật khẩu BCrypt, tạo giỏ hàng. 6. Trả access token + cookie refresh → tự đăng nhập, về trang chủ. |
| Luồng thay thế | 4a. Email/SĐT đã tồn tại → 409, hiển thị lỗi. 4b. Mật khẩu < 8 ký tự hoặc không có cả chữ và số → 400, hiển thị lỗi theo trường. |
| Hậu điều kiện | Tài khoản CUSTOMER mới. Mọi trường `role` gửi lên đều bị bỏ qua. |

### UC07 – Đăng nhập
| Mục | Nội dung |
|---|---|
| Tác nhân | Khách vãng lai (khách hàng hoặc admin) |
| Luồng chính | 1. Nhập email, mật khẩu. 2. Backend so khớp BCrypt. 3. Trả access token (30 phút, giữ trong bộ nhớ) và cookie `ps_refresh` HttpOnly. 4. ADMIN → /admin; CUSTOMER → trang trước đó hoặc trang chủ. |
| Luồng thay thế | 2a. Sai thông tin → 401 "Email hoặc mật khẩu không đúng". 2b. Tài khoản bị khóa → 403. |
| Ghi chú | Tải lại trang (F5): Frontend gọi /auth/refresh bằng cookie để khôi phục phiên. Sơ đồ: [sequence-login.puml](diagrams/sequence-login.puml). |

### UC11 – Quản lý giỏ hàng
| Mục | Nội dung |
|---|---|
| Tiền điều kiện | Đã đăng nhập vai trò CUSTOMER (khách vãng lai bấm "Thêm vào giỏ" → chuyển tới đăng nhập) |
| Luồng chính | Thêm sản phẩm (cộng dồn nếu đã có), tăng/giảm số lượng, xóa từng sản phẩm, xóa toàn bộ. Tạm tính luôn tính theo giá hiện tại trong DB. |
| Ràng buộc | Số lượng 1–99 và không vượt tồn kho; sản phẩm ngừng bán / hết hàng được đánh dấu "không khả dụng" và chặn đặt hàng. |

### UC13 – Đặt hàng COD
| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Tiền điều kiện | Đã đăng nhập; giỏ hàng có sản phẩm khả dụng |
| Luồng chính | 1. Từ giỏ hàng bấm "Tiến hành đặt hàng". 2. Chọn địa chỉ (hoặc thêm mới). 3. Nhập mã giảm giá (tùy chọn) – Backend preview tính tiền. 4. Phương thức thanh toán duy nhất: COD. 5. Bấm "Đặt hàng". 6. Backend trong 1 transaction: khóa sản phẩm, kiểm tra kho, kiểm tra mã, tính tiền, tạo đơn PENDING + chi tiết + payment UNPAID + lịch sử, trừ kho, xóa giỏ. 7. Hiển thị trang đặt hàng thành công với mã đơn. |
| Luồng thay thế | 6a. Không đủ hàng / ngừng bán → 400, không tạo đơn, không trừ kho. 6b. Mã không hợp lệ → 400. 6c. Địa chỉ không thuộc khách → 404. |
| Quy tắc | Giá, giảm giá, phí ship, tổng tiền do Backend tính – dữ liệu tiền từ Frontend bị bỏ qua. Phí ship 30.000đ, miễn phí khi ≥ 2.000.000đ. |
| Sơ đồ | [activity-checkout.puml](diagrams/activity-checkout.puml), [sequence-order.puml](diagrams/sequence-order.puml) |

### UC16 – Hủy đơn hàng
| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng (đơn PENDING của mình); Admin (đơn PENDING hoặc CONFIRMED) |
| Luồng chính | 1. Bấm "Hủy đơn", xác nhận, nhập lý do. 2. Backend khóa dòng đơn hàng, kiểm tra trạng thái. 3. Hoàn tồn kho, trả lượt mã giảm giá, payment → CANCELLED, đơn → CANCELLED, ghi lịch sử. |
| Luồng thay thế | Đơn đã CONFIRMED (đối với khách), SHIPPING, COMPLETED hoặc đã CANCELLED → 400; không hoàn kho thêm. |

### UC17 – Đánh giá sản phẩm
| Mục | Nội dung |
|---|---|
| Tiền điều kiện | Khách đã mua sản phẩm trong một đơn **COMPLETED** |
| Luồng chính | Chọn số sao 1–5, nhập nhận xét, gửi. Mỗi khách 1 đánh giá / sản phẩm, có thể sửa. |
| Luồng thay thế | Chưa mua → nút đánh giá không hiển thị, API trả 403. Đánh giá lần 2 → 409. |

### UA02 – Quản lý sản phẩm
| Mục | Nội dung |
|---|---|
| Tác nhân | Admin |
| Luồng chính | Xem danh sách (tìm theo tên/SKU, lọc thương hiệu, danh mục, trạng thái), thêm/sửa sản phẩm (tên, slug tự sinh, SKU, giá, giá KM, tồn kho, mô tả, ảnh upload hoặc URL, thông số kỹ thuật), cập nhật nhanh tồn kho, nổi bật, ngừng/mở bán, xóa. |
| Quy tắc | Giá > 0; giá KM ≤ giá gốc; tồn kho ≥ 0; SKU, slug duy nhất; ảnh upload chỉ JPG/PNG/WEBP/GIF ≤ 5MB. Sản phẩm đã có trong đơn hàng không bị xóa mà chuyển ngừng kinh doanh. |

### UA07–UA09 – Quản lý đơn hàng
| Mục | Nội dung |
|---|---|
| Tác nhân | Admin |
| Luồng chính | 1. Tìm/lọc đơn theo mã, tên, SĐT, trạng thái đơn, trạng thái thanh toán. 2. Xem chi tiết: khách hàng, địa chỉ, sản phẩm, tiền, lịch sử. 3. Chuyển trạng thái theo thứ tự PENDING → CONFIRMED → SHIPPING → COMPLETED. 4. Khi giao hàng thu tiền xong: xác nhận "Đã thu tiền COD" (PAID). 5. Ghi chú nội bộ. |
| Quy tắc | Không nhảy cóc, không quay lui; COMPLETED chỉ khi đã PAID; hủy chỉ từ PENDING/CONFIRMED (hoàn kho 1 lần). Doanh thu chỉ tính đơn COMPLETED + PAID. |

### UA10 – Quản lý khách hàng
| Mục | Nội dung |
|---|---|
| Luồng chính | Xem danh sách, tìm kiếm, xem chi tiết và lịch sử đơn, khóa / mở khóa. |
| Quy tắc | Không khóa được tài khoản đang đăng nhập (chính mình) hoặc tài khoản ADMIN. Khóa có hiệu lực ngay: refresh token bị thu hồi, access token bị từ chối (401 ACCOUNT_LOCKED). |

### UA11 – Quản lý mã giảm giá
| Mục | Nội dung |
|---|---|
| Luồng chính | Thêm/sửa/xóa, bật/tắt mã; cấu hình loại (% hoặc cố định), giá trị, mức giảm tối đa, đơn tối thiểu, số lượt, thời gian hiệu lực. |
| Quy tắc | Mã duy nhất, chữ hoa; % ≤ 100; ngày kết thúc > ngày bắt đầu; mã đã dùng trong đơn không xóa được (chỉ tắt). |
