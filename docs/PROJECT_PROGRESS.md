# Tiến độ dự án PHONEStore

Cập nhật: 22/12/2026 (sau rà soát cuối)

## 1. Trạng thái tổng quát

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| Phân tích yêu cầu, Use Case | Hoàn thành | [USE_CASE.md](USE_CASE.md) |
| Thiết kế CSDL (17 bảng) | Hoàn thành | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) |
| Migration Flyway V1–V4 + dữ liệu mẫu | Hoàn thành | 23 điện thoại, 2 tài khoản demo, 4 mã giảm giá |
| Backend: bảo mật JWT + refresh cookie | Hoàn thành | Đã kiểm thử 20 ca AUTH |
| Backend: sản phẩm, thương hiệu, danh mục | Hoàn thành | |
| Backend: giỏ hàng, địa chỉ, đặt hàng COD | Hoàn thành | Khóa bi quan chống bán vượt kho |
| Backend: đơn hàng, thanh toán COD, lịch sử trạng thái | Hoàn thành | |
| Backend: mã giảm giá, đánh giá, người dùng, dashboard | Hoàn thành | |
| Frontend: trang khách hàng (12 trang + đăng nhập, đăng ký) | Hoàn thành | |
| Frontend: trang quản trị (12 trang) | Hoàn thành | |
| Unit test Backend | Hoàn thành | 17/17 PASS |
| Kiểm thử API end-to-end | Hoàn thành | 104/104 PASS |
| Kiểm thử giao diện (smoke) | Hoàn thành | 33/33 PASS, 28 ảnh chụp |
| Kiểm tra chỉ-đọc (rà soát cuối) | Hoàn thành | API 36/36, giao diện 29/29 (dev và production) |
| Tài liệu | Hoàn thành | Thư mục `docs/` |
| Sơ đồ PlantUML | 7 file `.puml`; đã xuất PNG 3/7 (activity, 2 sequence) | Use case, ERD, component, deployment cần Graphviz – xem CHECKLIST_FINAL_SUBMISSION.md mục 2 |

## 2. Nhật ký thực hiện

| Giai đoạn | Công việc |
|---|---|
| 1. Khởi tạo | Tạo cấu trúc `backend/`, `frontend/`, `database/`, `docs/`, `tests/`; cấu hình Maven, Spring Boot 3.5, Vite + React. |
| 2. CSDL | Viết V1 (schema 17 bảng, PK/FK/UK/CHECK/index), V2 (vai trò, thương hiệu, danh mục), V3 (23 sản phẩm + ảnh + thông số), V4 (tài khoản demo BCrypt, địa chỉ, mã giảm giá). |
| 3. Backend lõi | Entity, Repository, DTO, Mapper, xử lý lỗi tập trung, SecurityConfig, JwtService, filter, refresh token rotation. |
| 4. Nghiệp vụ | Service cho sản phẩm (lọc bằng Specification), giỏ hàng, đặt hàng (transaction + `FOR UPDATE`), hủy đơn hoàn kho, mã giảm giá, đánh giá, dashboard, upload ảnh. |
| 5. Controller | 8 controller khách hàng/công khai + 8 controller quản trị. |
| 6. Kết nối DB thật | Tạo DB và user MySQL riêng; sửa lỗi kiểu cột `token_hash` khi Hibernate validate. |
| 7. Frontend | Theme, layout, context (Auth/Cart/Toast), service gọi API, route bảo vệ, toàn bộ trang khách hàng và quản trị. |
| 8. Kiểm thử | Viết `tests/api-e2e.mjs`, `tests/ui-smoke.mjs`; sửa các lỗi phát hiện (xem TEST_CASES.md mục 5). |
| 9. Dữ liệu demo | Reset DB, chạy `tests/seed-demo-orders.mjs` tạo 7 đơn ở đủ trạng thái và 3 đánh giá. |
| 10. Tài liệu | README, hướng dẫn cài đặt, API, CSDL, Use Case, test case, báo cáo, sơ đồ. |
| 11. Rà soát cuối | Đối chiếu DB ↔ Entity ↔ API ↔ React; lazy-load trang admin (hết cảnh báo bundle); bỏ user mặc định của Spring; để trống `JWT_SECRET` mẫu; thử cài trên DB mới (2 cách); thêm script kiểm tra chỉ-đọc; tách kết quả kiểm thử trước/sau reset DB; checklist nộp bài. |

## 3. Việc có thể làm tiếp (ngoài phạm vi hiện tại)

- Quên mật khẩu qua email (cần dịch vụ gửi mail).
- Lưu ảnh sản phẩm mẫu trên máy chủ thay vì dùng URL công khai.
- Test tích hợp Spring Boot với Testcontainers MySQL.
- Triển khai HTTPS, bật `COOKIE_SECURE=true`.
