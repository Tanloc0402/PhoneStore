-- =====================================================================
-- PHONEStore - V4: Tai khoan demo va ma giam gia
-- Mat khau duoc ma hoa BCrypt (cost 10), sinh bang BCryptPasswordEncoder.
--   admin@phonestore.vn    / Admin@123     (ADMIN)
--   customer@phonestore.vn / Customer@123  (CUSTOMER)
-- Day la tai khoan DEMO cho moi truong phat trien; hay doi mat khau khi trien khai that.
-- =====================================================================

INSERT INTO users (id, role_id, full_name, email, phone, password_hash, is_active) VALUES
(1, 1, 'Quản trị viên', 'admin@phonestore.vn', '0900000001',
 '$2a$10$tEuzom6RkfxsLaXl5xCDrOSn0c.CHp1D1MsJN9XUdj5ZaIUORkxYy', TRUE),
(2, 2, 'Nguyễn Văn An', 'customer@phonestore.vn', '0900000002',
 '$2a$10$ts3/r4lZhpb9PKQkZHScP.gLQb8m0XPwhEnqMVz4oLb.Mnm5yKnvW', TRUE);

INSERT INTO carts (user_id) VALUES (2);

INSERT INTO addresses (user_id, recipient_name, phone, province, district, ward, street_address, is_default) VALUES
(2, 'Nguyễn Văn An', '0900000002', 'TP. Hồ Chí Minh', 'Quận 1', 'Phường Bến Nghé', '12 Nguyễn Huệ', TRUE);

INSERT INTO coupons (code, description, discount_type, discount_value, max_discount_amount, min_order_value, usage_limit, used_count, start_date, end_date, is_active) VALUES
('WELCOME10', 'Giảm 10% (tối đa 500.000đ) cho đơn từ 3.000.000đ', 'PERCENT', 10, 500000, 3000000, 100, 0, '2024-01-01 00:00:00', '2030-12-31 23:59:59', TRUE),
('GIAM300K', 'Giảm 300.000đ cho đơn từ 5.000.000đ', 'FIXED', 300000, NULL, 5000000, 50, 0, '2024-01-01 00:00:00', '2030-12-31 23:59:59', TRUE),
('FLAGSHIP1TR', 'Giảm 1.000.000đ cho đơn từ 20.000.000đ', 'FIXED', 1000000, NULL, 20000000, 20, 0, '2024-01-01 00:00:00', '2030-12-31 23:59:59', TRUE),
('HETHAN2023', 'Mã đã hết hạn (dùng để kiểm thử)', 'PERCENT', 20, 1000000, 0, 10, 0, '2023-01-01 00:00:00', '2023-12-31 23:59:59', TRUE);
