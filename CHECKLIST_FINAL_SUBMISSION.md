# Checklist trước khi nộp đồ án PHONEStore

Đánh dấu `[x]` khi đã làm xong. Các mục **(bắt buộc)** phải hoàn thành trước khi nộp.

## 1. Thông tin cá nhân trong tài liệu

- [ ] **(bắt buộc)** Điền họ tên, MSSV, lớp, giảng viên hướng dẫn, học kỳ ở trang bìa `docs/BAO_CAO_DO_AN.md` (dòng *"Sinh viên điền: …"*).
- [ ] Nếu nhà trường yêu cầu file Word/PDF: chuyển `docs/BAO_CAO_DO_AN.md` sang Word/PDF và kiểm tra 28 hình ở Chương 4 hiển thị đủ (ảnh nằm trong `docs/screenshots/`, đường dẫn tương đối).
- [ ] Đọc lại toàn bộ báo cáo và sửa phần văn phong theo cách viết của mình (bạn sẽ phải trả lời câu hỏi về mọi nội dung trong đó).

## 2. Sơ đồ PlantUML

Đã có sẵn 3 ảnh: `activity-checkout.png`, `sequence-login.png`, `sequence-order.png` (đã chèn vào báo cáo, Hình 3.1–3.3).

- [ ] **(bắt buộc)** Xuất 4 ảnh còn lại: `usecase.png`, `erd.png`, `component.png`, `deployment.png` (cần Graphviz hoặc dùng công cụ online), lưu vào `docs/diagrams/` và chèn vào báo cáo ở mục 3.3, 3.4, 3.5:
  - VS Code: cài extension *PlantUML* → mở file `.puml` → `Alt + D` để xem, chuột phải → *Export Current Diagram*; hoặc
  - Dán nội dung file vào https://www.plantuml.com/plantuml rồi tải PNG.
- [ ] Mở từng ảnh, kiểm tra chữ tiếng Việt hiển thị đúng và sơ đồ không bị cắt.
- [ ] Sau khi có ảnh, xóa dòng hạn chế số 7 (về sơ đồ chưa xuất ảnh) ở mục 5.2 của báo cáo.

## 3. Bảo mật và Git

- [ ] **(bắt buộc)** Tạo repository Git riêng cho dự án. Hiện tại Git nhận thư mục gốc `C:/` là repository (báo lỗi *dubious ownership*), nên **không** commit từ đó:
  ```powershell
  cd C:\Users\Admin\PHONEStore
  git init
  git add .
  git status            # kiem tra KHONG co backend/.env, frontend/.env, node_modules, target, dist
  git commit -m "PHONEStore - do an mon hoc"
  ```
- [ ] **(bắt buộc)** Chạy `git status --ignored` và xác nhận `backend/.env` nằm trong danh sách *Ignored files*.
- [ ] Không đưa mật khẩu MySQL root, mật khẩu user `phonestore` hay `JWT_SECRET` vào báo cáo, slide, ảnh chụp màn hình hoặc tin nhắn gửi giảng viên.
- [ ] Nếu đẩy lên GitHub: để repository ở chế độ **Private**, trừ khi giảng viên yêu cầu khác.

## 4. Đóng gói file nộp (nếu nộp file nén)

- [ ] **(bắt buộc)** Không đưa vào file nén: `backend/.env`, `frontend/.env`, `node_modules/` (frontend và tests), `backend/target/`, `frontend/dist/`, `backend/uploads/`, `tests/*-result.json`.
- [ ] Phải có trong file nén: `backend/.env.example`, `frontend/.env.example`, `database/phonestore.sql`, `docs/`, `README.md`.
- [ ] Giải nén thử ra một thư mục khác, làm theo `README.md` từ đầu (tạo DB mới → Backend → Frontend) để chắc chắn chạy được.

## 5. Dữ liệu demo trước buổi bảo vệ

Database hiện tại có thêm dữ liệu do script kiểm thử giao diện tạo: 2 tài khoản "Khách Hàng UI" (email `ui_…@example.com`) và 2 đơn OPPO A58 (#8 Đã xác nhận, #9 Đang giao). Chọn **một** trong hai cách:

- [ ] **Giữ nguyên** dữ liệu hiện tại (có đủ đơn ở mọi trạng thái, dashboard có doanh thu); **hoặc**
- [ ] **Làm sạch**: sao lưu rồi reset database theo `database/README_DATABASE.md`, khởi động lại Backend, rồi chạy `node tests\seed-demo-orders.mjs` để có lại 7 đơn demo và 3 đánh giá.

Trong cả hai trường hợp:

- [ ] Sao lưu database trước buổi bảo vệ:
  ```powershell
  mysqldump -u root -p --default-character-set=utf8mb4 phonestore > phonestore_backup.sql
  ```
- [ ] **Không** chạy `tests\api-e2e.mjs` hay `tests\ui-smoke.mjs` trên database demo, vì hai script này tạo thêm dữ liệu test và `ui-smoke` ghi đè ảnh chụp. Muốn trình diễn kiểm thử thì dùng `node tests\readonly-check-api.mjs`.
- [ ] Đơn hàng demo đều có ngày 22/12/2026, nên biểu đồ doanh thu theo tháng chỉ có cột tháng 12. Chuẩn bị sẵn câu giải thích nếu được hỏi.

## 6. Máy dùng để bảo vệ

- [ ] Cài đủ JDK 17+, Maven, Node.js 20+, MySQL 8+ (máy hiện tại dùng MySQL 9.1; Flyway in cảnh báo "upgrade recommended" nhưng vẫn chạy đúng).
- [ ] Có kết nối Internet: ảnh sản phẩm mẫu là URL công khai. Nếu không có mạng, giao diện tự hiển thị ảnh mặc định.
- [ ] Mở web bằng `http://localhost:5173`, **không** dùng `127.0.0.1`.
- [ ] Trước giờ bảo vệ chạy kiểm tra nhanh (khoảng 1 phút, không đổi dữ liệu):
  ```powershell
  node tests\readonly-check-api.mjs
  cd tests; node readonly-check-ui.mjs
  ```
- [ ] Tập trước kịch bản trình diễn ở *Phụ lục C* của báo cáo (khoảng 10 phút).

## 7. Câu hỏi nên chuẩn bị trả lời

- [ ] Vì sao access token để trong bộ nhớ, còn refresh token để trong cookie HttpOnly? Xoay vòng refresh token để làm gì?
- [ ] Làm sao để hai người không cùng mua được chiếc điện thoại cuối cùng (`SELECT … FOR UPDATE`, transaction)?
- [ ] Vì sao `order_items` lưu lại tên và giá sản phẩm thay vì chỉ lưu `product_id`?
- [ ] Vì sao không tin giá Frontend gửi lên? Ai tính phí giao hàng?
- [ ] Ẩn menu admin ở Frontend có đủ để bảo mật không? (Không: Backend kiểm tra quyền, customer gọi API admin nhận 403.)
- [ ] Flyway là gì, vì sao dùng `ddl-auto=validate` mà không dùng `create`?
- [ ] Doanh thu được tính từ những đơn nào? (Chỉ đơn COMPLETED và đã PAID.)
