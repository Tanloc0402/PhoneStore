-- =====================================================================
-- PHONEStore - V2: Vai tro, thuong hieu, danh muc
-- =====================================================================

INSERT INTO roles (id, name, description) VALUES
(1, 'ADMIN', 'Quản trị viên hệ thống'),
(2, 'CUSTOMER', 'Khách hàng mua sắm');

INSERT INTO brands (id, name, slug, logo_url, description, is_active) VALUES
(1, 'Apple', 'apple', 'https://cdn.simpleicons.org/apple', 'Apple Inc. - nhà sản xuất iPhone với hệ điều hành iOS, nổi tiếng về thiết kế và hệ sinh thái đồng bộ.', TRUE),
(2, 'Samsung', 'samsung', 'https://cdn.simpleicons.org/samsung', 'Samsung Electronics - thương hiệu Android hàng đầu thế giới với dòng Galaxy S, Galaxy Z và Galaxy A.', TRUE),
(3, 'Xiaomi', 'xiaomi', 'https://cdn.simpleicons.org/xiaomi', 'Xiaomi - thương hiệu nổi bật với cấu hình mạnh, giá bán hợp lý, gồm dòng Xiaomi và Redmi.', TRUE),
(4, 'OPPO', 'oppo', 'https://cdn.simpleicons.org/oppo', 'OPPO - thương hiệu mạnh về camera chân dung, sạc nhanh SUPERVOOC và thiết kế thời trang.', TRUE),
(5, 'Vivo', 'vivo', 'https://cdn.simpleicons.org/vivo', 'vivo - thương hiệu chú trọng camera, hợp tác ZEISS ở dòng cao cấp X series.', TRUE);

INSERT INTO categories (id, name, slug, description, is_active) VALUES
(1, 'Điện thoại', 'dien-thoai', 'Điện thoại phổ thông, giá tốt, đáp ứng nhu cầu sử dụng hằng ngày.', TRUE),
(2, 'Điện thoại cao cấp', 'dien-thoai-cao-cap', 'Flagship với chip mạnh nhất, camera hàng đầu và thiết kế sang trọng.', TRUE),
(3, 'Điện thoại tầm trung', 'dien-thoai-tam-trung', 'Cân bằng giữa hiệu năng, camera, pin và giá bán.', TRUE);
