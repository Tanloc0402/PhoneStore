-- =====================================================================
-- PHONEStore - Script tao database day du (cau truc + du lieu mau)
-- MySQL 8.0+ | utf8mb4 | InnoDB
--
-- Noi dung file nay = 4 migration Flyway cua Backend gop lai:
--   V1__create_schema.sql, V2__seed_roles_brands_categories.sql,
--   V3__seed_products.sql, V4__seed_demo_users_coupons.sql
-- (nguon goc: backend/src/main/resources/db/migration)
--
-- CACH DUNG: xem database/README_DATABASE.md
-- Luu y: KHONG bat buoc chay file nay - Backend tu tao bang bang Flyway khi khoi dong.
-- Neu da chay file nay, Backend se "baseline" o phien ban 4 va khong chay lai V1-V4.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS phonestore
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE phonestore;

SET NAMES utf8mb4;


-- >>>>> V1__create_schema.sql
-- =====================================================================
-- PHONEStore - V1: Tao cau truc database
-- MySQL 8.0+, InnoDB, utf8mb4
-- =====================================================================

-- 1. Vai tro (ADMIN, CUSTOMER)
CREATE TABLE roles (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    name        VARCHAR(30)  NOT NULL,
    description VARCHAR(255) NULL,
    CONSTRAINT pk_roles PRIMARY KEY (id),
    CONSTRAINT uk_roles_name UNIQUE (name),
    CONSTRAINT ck_roles_name CHECK (name IN ('ADMIN', 'CUSTOMER'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 2. Nguoi dung
CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    role_id       BIGINT       NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    phone         VARCHAR(20)  NULL,
    password_hash VARCHAR(100) NOT NULL,
    avatar_url    VARCHAR(500) NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT uk_users_phone UNIQUE (phone),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_users_role ON users (role_id);
CREATE INDEX idx_users_full_name ON users (full_name);

-- 3. Refresh token (luu dang bam SHA-256, khong luu token goc)
CREATE TABLE refresh_tokens (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL,
    token_hash  CHAR(64)    NOT NULL,
    expires_at  DATETIME(6) NOT NULL,
    revoked     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_refresh_tokens PRIMARY KEY (id),
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

-- 4. Dia chi giao hang (1 user - N dia chi)
CREATE TABLE addresses (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    user_id        BIGINT       NOT NULL,
    recipient_name VARCHAR(100) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    province       VARCHAR(100) NOT NULL,
    district       VARCHAR(100) NOT NULL,
    ward           VARCHAR(100) NOT NULL,
    street_address VARCHAR(255) NOT NULL,
    is_default     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_addresses PRIMARY KEY (id),
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_addresses_user ON addresses (user_id);

-- 5. Thuong hieu
CREATE TABLE brands (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100) NOT NULL,
    slug        VARCHAR(120) NOT NULL,
    logo_url    VARCHAR(500) NULL,
    description VARCHAR(1000) NULL,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_brands PRIMARY KEY (id),
    CONSTRAINT uk_brands_name UNIQUE (name),
    CONSTRAINT uk_brands_slug UNIQUE (slug)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 6. Danh muc
CREATE TABLE categories (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100) NOT NULL,
    slug        VARCHAR(120) NOT NULL,
    description VARCHAR(1000) NULL,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uk_categories_name UNIQUE (name),
    CONSTRAINT uk_categories_slug UNIQUE (slug)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 7. San pham
CREATE TABLE products (
    id                BIGINT        NOT NULL AUTO_INCREMENT,
    brand_id          BIGINT        NOT NULL,
    category_id       BIGINT        NOT NULL,
    name              VARCHAR(200)  NOT NULL,
    slug              VARCHAR(220)  NOT NULL,
    sku               VARCHAR(50)   NOT NULL,
    short_description VARCHAR(500)  NULL,
    description       TEXT          NULL,
    price             DECIMAL(15,2) NOT NULL,
    sale_price        DECIMAL(15,2) NULL,
    -- Gia ban thuc te (cot sinh tu dong) dung de loc / sap xep theo gia
    final_price       DECIMAL(15,2) AS (COALESCE(sale_price, price)) STORED,
    stock_quantity    INT           NOT NULL DEFAULT 0,
    thumbnail_url     VARCHAR(500)  NULL,
    is_featured       BOOLEAN       NOT NULL DEFAULT FALSE,
    is_active         BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT uk_products_slug UNIQUE (slug),
    CONSTRAINT uk_products_sku UNIQUE (sku),
    CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands (id),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT ck_products_price CHECK (price > 0),
    CONSTRAINT ck_products_sale_price CHECK (sale_price IS NULL OR (sale_price > 0 AND sale_price <= price)),
    CONSTRAINT ck_products_stock CHECK (stock_quantity >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_products_brand ON products (brand_id);
CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_products_active_featured ON products (is_active, is_featured);
CREATE INDEX idx_products_created ON products (created_at);
CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_products_final_price ON products (final_price);

-- 8. Hinh anh san pham (1 san pham - N hinh)
CREATE TABLE product_images (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    product_id BIGINT       NOT NULL,
    image_url  VARCHAR(500) NOT NULL,
    sort_order INT          NOT NULL DEFAULT 0,
    CONSTRAINT pk_product_images PRIMARY KEY (id),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_product_images_product ON product_images (product_id);

-- 9. Thong so ky thuat (1 san pham - N thong so)
CREATE TABLE product_specifications (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    product_id BIGINT       NOT NULL,
    spec_name  VARCHAR(100) NOT NULL,
    spec_value VARCHAR(500) NOT NULL,
    sort_order INT          NOT NULL DEFAULT 0,
    CONSTRAINT pk_product_specifications PRIMARY KEY (id),
    CONSTRAINT uk_product_spec_name UNIQUE (product_id, spec_name),
    CONSTRAINT fk_product_specs_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 10. Gio hang (1 user - 1 gio hang)
CREATE TABLE carts (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_carts PRIMARY KEY (id),
    CONSTRAINT uk_carts_user UNIQUE (user_id),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 11. Chi tiet gio hang (bang trung gian N-N giua carts va products)
CREATE TABLE cart_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    cart_id    BIGINT      NOT NULL,
    product_id BIGINT      NOT NULL,
    quantity   INT         NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_cart_items PRIMARY KEY (id),
    CONSTRAINT uk_cart_items_cart_product UNIQUE (cart_id, product_id),
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts (id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT ck_cart_items_quantity CHECK (quantity > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 12. Ma giam gia
CREATE TABLE coupons (
    id                  BIGINT        NOT NULL AUTO_INCREMENT,
    code                VARCHAR(50)   NOT NULL,
    description         VARCHAR(255)  NULL,
    discount_type       VARCHAR(20)   NOT NULL,
    discount_value      DECIMAL(15,2) NOT NULL,
    max_discount_amount DECIMAL(15,2) NULL,
    min_order_value     DECIMAL(15,2) NOT NULL DEFAULT 0,
    usage_limit         INT           NULL,
    used_count          INT           NOT NULL DEFAULT 0,
    start_date          DATETIME(6)   NOT NULL,
    end_date            DATETIME(6)   NOT NULL,
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_coupons PRIMARY KEY (id),
    CONSTRAINT uk_coupons_code UNIQUE (code),
    CONSTRAINT ck_coupons_type CHECK (discount_type IN ('PERCENT', 'FIXED')),
    CONSTRAINT ck_coupons_value CHECK (discount_value > 0 AND (discount_type <> 'PERCENT' OR discount_value <= 100)),
    CONSTRAINT ck_coupons_min_order CHECK (min_order_value >= 0),
    CONSTRAINT ck_coupons_usage CHECK (usage_limit IS NULL OR usage_limit > 0),
    CONSTRAINT ck_coupons_used CHECK (used_count >= 0),
    CONSTRAINT ck_coupons_dates CHECK (end_date > start_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 13. Don hang
CREATE TABLE orders (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    order_code       VARCHAR(30)   NOT NULL,
    user_id          BIGINT        NOT NULL,
    address_id       BIGINT        NULL,
    coupon_id        BIGINT        NULL,
    recipient_name   VARCHAR(100)  NOT NULL,
    recipient_phone  VARCHAR(20)   NOT NULL,
    shipping_address VARCHAR(500)  NOT NULL,
    subtotal         DECIMAL(15,2) NOT NULL,
    discount_amount  DECIMAL(15,2) NOT NULL DEFAULT 0,
    shipping_fee     DECIMAL(15,2) NOT NULL DEFAULT 0,
    total_amount     DECIMAL(15,2) NOT NULL,
    payment_method   VARCHAR(20)   NOT NULL DEFAULT 'COD',
    payment_status   VARCHAR(20)   NOT NULL DEFAULT 'UNPAID',
    order_status     VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    customer_note    VARCHAR(500)  NULL,
    admin_note       VARCHAR(500)  NULL,
    placed_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    completed_at     DATETIME(6)   NULL,
    cancelled_at     DATETIME(6)   NULL,
    updated_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_orders PRIMARY KEY (id),
    CONSTRAINT uk_orders_code UNIQUE (order_code),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_orders_address FOREIGN KEY (address_id) REFERENCES addresses (id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (id) ON DELETE SET NULL,
    CONSTRAINT ck_orders_amounts CHECK (subtotal >= 0 AND discount_amount >= 0 AND shipping_fee >= 0 AND total_amount >= 0),
    CONSTRAINT ck_orders_payment_method CHECK (payment_method IN ('COD')),
    CONSTRAINT ck_orders_payment_status CHECK (payment_status IN ('UNPAID', 'PAID', 'CANCELLED')),
    CONSTRAINT ck_orders_status CHECK (order_status IN ('PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status ON orders (order_status);
CREATE INDEX idx_orders_placed_at ON orders (placed_at);

-- 14. Chi tiet don hang (luu snapshot ten, SKU, don gia tai thoi diem dat)
CREATE TABLE order_items (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    order_id     BIGINT        NOT NULL,
    product_id   BIGINT        NULL,
    product_name VARCHAR(200)  NOT NULL,
    product_sku  VARCHAR(50)   NOT NULL,
    thumbnail_url VARCHAR(500) NULL,
    unit_price   DECIMAL(15,2) NOT NULL,
    quantity     INT           NOT NULL,
    line_total   DECIMAL(15,2) NOT NULL,
    CONSTRAINT pk_order_items PRIMARY KEY (id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
    CONSTRAINT ck_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT ck_order_items_price CHECK (unit_price >= 0 AND line_total >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_product ON order_items (product_id);

-- 15. Thanh toan (1 don hang - 1 ban ghi thanh toan COD)
CREATE TABLE payments (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    order_id   BIGINT        NOT NULL,
    method     VARCHAR(20)   NOT NULL DEFAULT 'COD',
    amount     DECIMAL(15,2) NOT NULL,
    status     VARCHAR(20)   NOT NULL DEFAULT 'UNPAID',
    paid_at    DATETIME(6)   NULL,
    note       VARCHAR(255)  NULL,
    created_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_payments PRIMARY KEY (id),
    CONSTRAINT uk_payments_order UNIQUE (order_id),
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT ck_payments_method CHECK (method IN ('COD')),
    CONSTRAINT ck_payments_status CHECK (status IN ('UNPAID', 'PAID', 'CANCELLED')),
    CONSTRAINT ck_payments_amount CHECK (amount >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 16. Lich su trang thai don hang
CREATE TABLE order_status_histories (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    order_id    BIGINT       NOT NULL,
    from_status VARCHAR(20)  NULL,
    to_status   VARCHAR(20)  NOT NULL,
    note        VARCHAR(255) NULL,
    changed_by  BIGINT       NULL,
    changed_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_order_status_histories PRIMARY KEY (id),
    CONSTRAINT fk_osh_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_osh_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_osh_order ON order_status_histories (order_id);

-- 17. Danh gia san pham (moi khach hang danh gia 1 lan / san pham)
CREATE TABLE reviews (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    product_id BIGINT        NOT NULL,
    user_id    BIGINT        NOT NULL,
    rating     TINYINT       NOT NULL,
    comment    VARCHAR(1000) NULL,
    is_visible BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_reviews PRIMARY KEY (id),
    CONSTRAINT uk_reviews_product_user UNIQUE (product_id, user_id),
    CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX idx_reviews_product_visible ON reviews (product_id, is_visible);


-- >>>>> V2__seed_roles_brands_categories.sql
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


-- >>>>> V3__seed_products.sql
-- =====================================================================
-- PHONEStore - V3: Du lieu san pham demo (23 dien thoai)
-- Gia ban tham khao thi truong Viet Nam (VND)
-- category: 1 = Dien thoai (pho thong), 2 = Cao cap, 3 = Tam trung
-- =====================================================================

INSERT INTO products (id, brand_id, category_id, name, slug, sku, short_description, description, price, sale_price, stock_quantity, thumbnail_url, is_featured, is_active) VALUES
(1, 1, 2, 'iPhone 15 Pro Max 256GB', 'iphone-15-pro-max-256gb', 'APL-IP15PM-256',
 'Khung titan, chip A17 Pro, camera tele 5x, cổng USB-C.',
 'iPhone 15 Pro Max là mẫu iPhone cao cấp nhất năm 2023 với khung viền titan cấp độ hàng không vũ trụ, nhẹ hơn và bền hơn. Chip A17 Pro tiến trình 3nm mang lại hiệu năng đồ họa vượt trội, hỗ trợ ray tracing phần cứng. Hệ thống camera 48MP cùng ống kính tele 5x cho khả năng zoom quang học xa nhất từ trước đến nay trên iPhone. Nút Action mới có thể tùy biến, cổng USB-C hỗ trợ USB 3 tốc độ cao.',
 34990000, 29990000, 25, 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro-max.jpg', TRUE, TRUE),
(2, 1, 2, 'iPhone 15 Pro 128GB', 'iphone-15-pro-128gb', 'APL-IP15P-128',
 'Thiết kế titan nhỏ gọn, chip A17 Pro, nút Action.',
 'iPhone 15 Pro sở hữu kích thước 6.1 inch dễ cầm nắm nhưng vẫn mang đầy đủ sức mạnh của chip A17 Pro. Khung titan giúp máy nhẹ hơn đáng kể so với thế hệ trước. Camera chính 48MP hỗ trợ chụp ảnh chân dung thế hệ mới, quay video ProRes và Log.',
 28990000, 25490000, 18, 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro.jpg', TRUE, TRUE),
(3, 1, 2, 'iPhone 15 128GB', 'iphone-15-128gb', 'APL-IP15-128',
 'Dynamic Island, camera 48MP, mặt lưng kính pha màu.',
 'iPhone 15 mang Dynamic Island lên phiên bản tiêu chuẩn, camera chính 48MP cho ảnh sắc nét với khả năng zoom 2x chất lượng quang học. Chip A16 Bionic mạnh mẽ, thời lượng pin cả ngày và cổng USB-C tiện lợi.',
 22990000, 19990000, 30, 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15.jpg', FALSE, TRUE),
(4, 1, 2, 'iPhone 14 128GB', 'iphone-14-128gb', 'APL-IP14-128',
 'Chip A15 Bionic, camera kép 12MP, phát hiện va chạm.',
 'iPhone 14 trang bị chip A15 Bionic 5 nhân GPU, camera kép 12MP cải thiện khả năng chụp thiếu sáng với Photonic Engine. Máy hỗ trợ tính năng phát hiện va chạm và chế độ quay Action mode chống rung mạnh mẽ.',
 17990000, 16490000, 4, 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-14.jpg', FALSE, TRUE),
(5, 1, 3, 'iPhone 13 128GB', 'iphone-13-128gb', 'APL-IP13-128',
 'Lựa chọn iPhone giá tốt, chip A15, pin bền bỉ.',
 'iPhone 13 vẫn là lựa chọn đáng giá với chip A15 Bionic, màn hình Super Retina XDR 6.1 inch, camera kép với chế độ Điện ảnh và thời lượng pin tốt. Phù hợp với người dùng muốn trải nghiệm iOS với chi phí hợp lý.',
 13990000, 12990000, 12, 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-13.jpg', FALSE, TRUE),
(6, 2, 2, 'Samsung Galaxy S24 Ultra 256GB', 'samsung-galaxy-s24-ultra-256gb', 'SS-S24U-256',
 'Galaxy AI, khung titan, bút S Pen, camera 200MP.',
 'Galaxy S24 Ultra là flagship mạnh nhất của Samsung với Galaxy AI hỗ trợ dịch cuộc gọi trực tiếp, khoanh tròn để tìm kiếm. Khung titan bền bỉ, màn hình phẳng 6.8 inch chống chói, camera 200MP cùng zoom quang học 5x và bút S Pen tích hợp.',
 33990000, 27990000, 20, 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s24-ultra-5g-sm-s928-stylus.jpg', TRUE, TRUE),
(7, 2, 2, 'Samsung Galaxy S24 256GB', 'samsung-galaxy-s24-256gb', 'SS-S24-256',
 'Nhỏ gọn, Galaxy AI, màn hình 120Hz sáng 2600 nits.',
 'Galaxy S24 sở hữu thiết kế nhỏ gọn 6.2 inch, màn hình Dynamic AMOLED 2X 120Hz cực sáng, chip Exynos 2400 mạnh mẽ và đầy đủ tính năng Galaxy AI. Cam kết 7 năm cập nhật hệ điều hành.',
 22990000, 18990000, 15, 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s24-5g-sm-s921.jpg', FALSE, TRUE),
(8, 2, 2, 'Samsung Galaxy Z Flip5 256GB', 'samsung-galaxy-z-flip5-256gb', 'SS-ZFLIP5-256',
 'Điện thoại gập vỏ sò, màn hình phụ Flex Window 3.4 inch.',
 'Galaxy Z Flip5 mang đến trải nghiệm gập thời trang với bản lề Flex không khe hở, màn hình ngoài Flex Window 3.4 inch cho phép dùng ứng dụng mà không cần mở máy. Chip Snapdragon 8 Gen 2 for Galaxy.',
 25990000, 16990000, 3, 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-z-flip5-5g.jpg', TRUE, TRUE),
(9, 2, 3, 'Samsung Galaxy A55 5G 8GB/128GB', 'samsung-galaxy-a55-5g-128gb', 'SS-A55-128',
 'Khung kim loại, kháng nước IP67, camera OIS 50MP.',
 'Galaxy A55 5G là mẫu tầm trung cao cấp với khung kim loại, mặt kính Gorilla Glass Victus+, kháng nước IP67. Màn hình Super AMOLED 120Hz, camera chính 50MP chống rung quang học và bảo mật Samsung Knox Vault.',
 9990000, 8990000, 35, 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a55.jpg', FALSE, TRUE),
(10, 2, 3, 'Samsung Galaxy A35 5G 8GB/128GB', 'samsung-galaxy-a35-5g-128gb', 'SS-A35-128',
 'Màn hình Super AMOLED 120Hz, pin 5000mAh, IP67.',
 'Galaxy A35 5G mang thiết kế mặt lưng kính sang trọng, màn hình 6.6 inch Super AMOLED, pin 5000mAh dùng thoải mái cả ngày, camera 50MP có OIS và chuẩn kháng nước IP67.',
 8290000, 7190000, 40, 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a35.jpg', FALSE, TRUE),
(11, 3, 2, 'Xiaomi 14 12GB/256GB', 'xiaomi-14-256gb', 'XM-14-256',
 'Ống kính Leica, Snapdragon 8 Gen 3, sạc nhanh 90W.',
 'Xiaomi 14 hợp tác cùng Leica với cụm 3 camera 50MP, cảm biến Light Fusion 900. Chip Snapdragon 8 Gen 3 hàng đầu, màn hình 6.36 inch 120Hz LTPO, sạc nhanh 90W và sạc không dây 50W.',
 22990000, 19990000, 14, 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-14.jpg', TRUE, TRUE),
(12, 3, 3, 'Xiaomi 13T 12GB/256GB', 'xiaomi-13t-256gb', 'XM-13T-256',
 'Camera Leica, màn hình 144Hz, kháng nước IP68.',
 'Xiaomi 13T sở hữu camera đồng chế tác Leica, màn hình CrystalRes AMOLED 144Hz, chip Dimensity 8200-Ultra, sạc nhanh 67W và kháng nước IP68 - cấu hình hiếm có ở phân khúc tầm trung.',
 11990000, 10490000, 22, 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-13t.jpg', FALSE, TRUE),
(13, 3, 3, 'Xiaomi Redmi Note 13 Pro 8GB/256GB', 'xiaomi-redmi-note-13-pro-256gb', 'XM-RN13P-256',
 'Camera 200MP, màn hình AMOLED 120Hz, sạc 67W.',
 'Redmi Note 13 Pro trang bị camera chính 200MP có OIS, màn hình AMOLED 6.67 inch 1.5K 120Hz, chip Helio G99-Ultra và sạc nhanh 67W. Một trong những lựa chọn đáng giá nhất phân khúc.',
 7290000, 6490000, 50, 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-pro-4g.jpg', FALSE, TRUE),
(14, 3, 1, 'Xiaomi Redmi Note 13 6GB/128GB', 'xiaomi-redmi-note-13-128gb', 'XM-RN13-128',
 'Màn hình AMOLED 120Hz, camera 108MP, giá tốt.',
 'Redmi Note 13 mang màn hình AMOLED 120Hz viền mỏng, camera chính 108MP, chip Snapdragon 685 tiết kiệm điện cùng pin 5000mAh sạc nhanh 33W.',
 4890000, 4490000, 60, 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-4g.jpg', FALSE, TRUE),
(15, 4, 2, 'OPPO Find N3 Flip 12GB/256GB', 'oppo-find-n3-flip-256gb', 'OP-FN3F-256',
 'Gập vỏ sò, 3 camera Hasselblad, màn hình phụ dọc.',
 'OPPO Find N3 Flip là điện thoại gập vỏ sò đầu tiên có 3 camera, tinh chỉnh màu sắc bởi Hasselblad. Bản lề Flexion không nếp gấp, màn hình phụ 3.26 inch dạng dọc, chip Dimensity 9200.',
 22990000, 19990000, 8, 'https://fdn2.gsmarena.com/vv/bigpic/oppo-find-n3-flip.jpg', TRUE, TRUE),
(16, 4, 3, 'OPPO Reno11 F 5G 8GB/256GB', 'oppo-reno11-f-5g-256gb', 'OP-RN11F-256',
 'Thiết kế mỏng nhẹ, camera chân dung 64MP, sạc 67W.',
 'OPPO Reno11 F 5G có thiết kế mỏng nhẹ thời trang, màn hình AMOLED 120Hz, camera chính 64MP chuyên chân dung, sạc nhanh SUPERVOOC 67W và kháng nước IP65.',
 8990000, NULL, 26, 'https://fdn2.gsmarena.com/vv/bigpic/oppo-reno11-f-5g.jpg', FALSE, TRUE),
(17, 4, 3, 'OPPO Reno10 5G 8GB/256GB', 'oppo-reno10-5g-256gb', 'OP-RN10-256',
 'Camera tele chân dung 32MP, màn hình cong 3D.',
 'OPPO Reno10 5G sở hữu camera tele chân dung 32MP hiếm có ở phân khúc, màn hình AMOLED cong 3D 120Hz, sạc nhanh 67W và thiết kế sang trọng.',
 9990000, 7990000, 2, 'https://fdn2.gsmarena.com/vv/bigpic/oppo-reno10.jpg', FALSE, TRUE),
(18, 4, 1, 'OPPO A79 5G 8GB/256GB', 'oppo-a79-5g-256gb', 'OP-A79-256',
 'Kết nối 5G, màn hình 90Hz, pin 5000mAh.',
 'OPPO A79 5G là lựa chọn 5G giá phải chăng với màn hình 6.72 inch 90Hz, bộ nhớ 256GB rộng rãi, loa kép âm lượng lớn và pin 5000mAh sạc nhanh 33W.',
 6490000, 5990000, 30, 'https://fdn2.gsmarena.com/vv/bigpic/oppo-a79-5g.jpg', FALSE, TRUE),
(19, 4, 1, 'OPPO A58 6GB/128GB', 'oppo-a58-128gb', 'OP-A58-128',
 'Màn hình lớn 6.72 inch, loa kép, sạc 33W.',
 'OPPO A58 có màn hình FHD+ 6.72 inch, loa kép stereo, camera 50MP và pin 5000mAh với sạc nhanh SUPERVOOC 33W, phù hợp giải trí và học tập.',
 4690000, 4290000, 45, 'https://fdn2.gsmarena.com/vv/bigpic/oppo-a58-4g.jpg', FALSE, TRUE),
(20, 5, 2, 'vivo X100 Pro 16GB/512GB', 'vivo-x100-pro-512gb', 'VV-X100P-512',
 'Camera ZEISS APO tele, Dimensity 9300, pin 5400mAh.',
 'vivo X100 Pro là flagship nhiếp ảnh với ống kính tele ZEISS APO 50MP, cảm biến 1 inch, chip Dimensity 9300 cùng chip ảnh V3 tự phát triển. Pin 5400mAh sạc nhanh 100W.',
 24990000, 22990000, 10, 'https://fdn2.gsmarena.com/vv/bigpic/vivo-x100-pro.jpg', TRUE, TRUE),
(21, 5, 3, 'vivo V29e 5G 8GB/256GB', 'vivo-v29e-5g-256gb', 'VV-V29E-256',
 'Siêu mỏng 7.57mm, đèn Aura chân dung, camera trước 50MP.',
 'vivo V29e 5G có thiết kế siêu mỏng, màn hình AMOLED cong 120Hz, đèn vòng Aura hỗ trợ chụp chân dung ban đêm và camera selfie 50MP tự động lấy nét.',
 8990000, 7990000, 20, 'https://fdn2.gsmarena.com/vv/bigpic/vivo-v29e.jpg', FALSE, TRUE),
(22, 5, 3, 'vivo Y100 8GB/128GB', 'vivo-y100-128gb', 'VV-Y100-128',
 'Mặt lưng đổi màu, AMOLED 120Hz, sạc 80W.',
 'vivo Y100 có mặt lưng đổi màu dưới ánh nắng, màn hình AMOLED 120Hz, camera 50MP và sạc siêu nhanh 80W cùng pin 5000mAh.',
 7690000, 6990000, 28, 'https://fdn2.gsmarena.com/vv/bigpic/vivo-y100.jpg', FALSE, TRUE),
(23, 5, 1, 'vivo Y36 8GB/128GB', 'vivo-y36-128gb', 'VV-Y36-128',
 'Thiết kế đẹp, pin 5000mAh, sạc 44W, kháng nước IP54.',
 'vivo Y36 sở hữu thiết kế mặt lưng kính lấp lánh, màn hình 6.64 inch 90Hz, camera 50MP, pin 5000mAh sạc nhanh 44W, phù hợp học sinh, sinh viên.',
 5490000, 4990000, 38, 'https://fdn2.gsmarena.com/vv/bigpic/vivo-y36.jpg', FALSE, TRUE);

-- Moi san pham co it nhat 1 hinh trong thu vien anh
INSERT INTO product_images (product_id, image_url, sort_order)
SELECT id, thumbnail_url, 0 FROM products;

-- Thong so ky thuat
INSERT INTO product_specifications (product_id, spec_name, spec_value, sort_order) VALUES
(1,'Màn hình','6.7 inch Super Retina XDR OLED, 120Hz',1),(1,'Chip','Apple A17 Pro (3nm)',2),(1,'RAM','8 GB',3),(1,'Bộ nhớ trong','256 GB',4),(1,'Camera sau','48MP + 12MP + 12MP (tele 5x)',5),(1,'Camera trước','12 MP',6),(1,'Pin','4441 mAh, sạc nhanh 20W',7),(1,'Hệ điều hành','iOS 17',8),
(2,'Màn hình','6.1 inch Super Retina XDR OLED, 120Hz',1),(2,'Chip','Apple A17 Pro (3nm)',2),(2,'RAM','8 GB',3),(2,'Bộ nhớ trong','128 GB',4),(2,'Camera sau','48MP + 12MP + 12MP (tele 3x)',5),(2,'Camera trước','12 MP',6),(2,'Pin','3274 mAh, sạc nhanh 20W',7),(2,'Hệ điều hành','iOS 17',8),
(3,'Màn hình','6.1 inch Super Retina XDR OLED, 60Hz',1),(3,'Chip','Apple A16 Bionic',2),(3,'RAM','6 GB',3),(3,'Bộ nhớ trong','128 GB',4),(3,'Camera sau','48MP + 12MP',5),(3,'Camera trước','12 MP',6),(3,'Pin','3349 mAh, sạc nhanh 20W',7),(3,'Hệ điều hành','iOS 17',8),
(4,'Màn hình','6.1 inch Super Retina XDR OLED',1),(4,'Chip','Apple A15 Bionic (5 nhân GPU)',2),(4,'RAM','6 GB',3),(4,'Bộ nhớ trong','128 GB',4),(4,'Camera sau','12MP + 12MP',5),(4,'Camera trước','12 MP',6),(4,'Pin','3279 mAh, sạc nhanh 20W',7),(4,'Hệ điều hành','iOS 16',8),
(5,'Màn hình','6.1 inch Super Retina XDR OLED',1),(5,'Chip','Apple A15 Bionic',2),(5,'RAM','4 GB',3),(5,'Bộ nhớ trong','128 GB',4),(5,'Camera sau','12MP + 12MP',5),(5,'Camera trước','12 MP',6),(5,'Pin','3240 mAh, sạc nhanh 20W',7),(5,'Hệ điều hành','iOS 15',8),
(6,'Màn hình','6.8 inch Dynamic AMOLED 2X, QHD+, 120Hz',1),(6,'Chip','Snapdragon 8 Gen 3 for Galaxy',2),(6,'RAM','12 GB',3),(6,'Bộ nhớ trong','256 GB',4),(6,'Camera sau','200MP + 50MP + 12MP + 10MP',5),(6,'Camera trước','12 MP',6),(6,'Pin','5000 mAh, sạc nhanh 45W',7),(6,'Hệ điều hành','Android 14, One UI 6.1',8),
(7,'Màn hình','6.2 inch Dynamic AMOLED 2X, FHD+, 120Hz',1),(7,'Chip','Exynos 2400',2),(7,'RAM','8 GB',3),(7,'Bộ nhớ trong','256 GB',4),(7,'Camera sau','50MP + 12MP + 10MP',5),(7,'Camera trước','12 MP',6),(7,'Pin','4000 mAh, sạc nhanh 25W',7),(7,'Hệ điều hành','Android 14, One UI 6.1',8),
(8,'Màn hình','Chính 6.7 inch Dynamic AMOLED 2X 120Hz; phụ 3.4 inch',1),(8,'Chip','Snapdragon 8 Gen 2 for Galaxy',2),(8,'RAM','8 GB',3),(8,'Bộ nhớ trong','256 GB',4),(8,'Camera sau','12MP + 12MP',5),(8,'Camera trước','10 MP',6),(8,'Pin','3700 mAh, sạc nhanh 25W',7),(8,'Hệ điều hành','Android 13, One UI 5.1.1',8),
(9,'Màn hình','6.6 inch Super AMOLED, FHD+, 120Hz',1),(9,'Chip','Exynos 1480',2),(9,'RAM','8 GB',3),(9,'Bộ nhớ trong','128 GB',4),(9,'Camera sau','50MP + 12MP + 5MP',5),(9,'Camera trước','32 MP',6),(9,'Pin','5000 mAh, sạc nhanh 25W',7),(9,'Hệ điều hành','Android 14, One UI 6.1',8),
(10,'Màn hình','6.6 inch Super AMOLED, FHD+, 120Hz',1),(10,'Chip','Exynos 1380',2),(10,'RAM','8 GB',3),(10,'Bộ nhớ trong','128 GB',4),(10,'Camera sau','50MP + 8MP + 5MP',5),(10,'Camera trước','13 MP',6),(10,'Pin','5000 mAh, sạc nhanh 25W',7),(10,'Hệ điều hành','Android 14, One UI 6.1',8),
(11,'Màn hình','6.36 inch LTPO OLED, 1.5K, 120Hz',1),(11,'Chip','Snapdragon 8 Gen 3',2),(11,'RAM','12 GB',3),(11,'Bộ nhớ trong','256 GB',4),(11,'Camera sau','50MP + 50MP + 50MP (Leica)',5),(11,'Camera trước','32 MP',6),(11,'Pin','4610 mAh, sạc nhanh 90W',7),(11,'Hệ điều hành','Android 14, HyperOS',8),
(12,'Màn hình','6.67 inch CrystalRes AMOLED, 1.5K, 144Hz',1),(12,'Chip','MediaTek Dimensity 8200-Ultra',2),(12,'RAM','12 GB',3),(12,'Bộ nhớ trong','256 GB',4),(12,'Camera sau','50MP + 50MP + 12MP (Leica)',5),(12,'Camera trước','20 MP',6),(12,'Pin','5000 mAh, sạc nhanh 67W',7),(12,'Hệ điều hành','Android 13, MIUI 14',8),
(13,'Màn hình','6.67 inch AMOLED, 1.5K, 120Hz',1),(13,'Chip','MediaTek Helio G99-Ultra',2),(13,'RAM','8 GB',3),(13,'Bộ nhớ trong','256 GB',4),(13,'Camera sau','200MP + 8MP + 2MP',5),(13,'Camera trước','16 MP',6),(13,'Pin','5000 mAh, sạc nhanh 67W',7),(13,'Hệ điều hành','Android 13, MIUI 14',8),
(14,'Màn hình','6.67 inch AMOLED, FHD+, 120Hz',1),(14,'Chip','Snapdragon 685',2),(14,'RAM','6 GB',3),(14,'Bộ nhớ trong','128 GB',4),(14,'Camera sau','108MP + 8MP + 2MP',5),(14,'Camera trước','16 MP',6),(14,'Pin','5000 mAh, sạc nhanh 33W',7),(14,'Hệ điều hành','Android 13, MIUI 14',8),
(15,'Màn hình','Chính 6.8 inch AMOLED 120Hz; phụ 3.26 inch',1),(15,'Chip','MediaTek Dimensity 9200',2),(15,'RAM','12 GB',3),(15,'Bộ nhớ trong','256 GB',4),(15,'Camera sau','50MP + 48MP + 32MP (Hasselblad)',5),(15,'Camera trước','32 MP',6),(15,'Pin','4300 mAh, sạc nhanh 44W',7),(15,'Hệ điều hành','Android 13, ColorOS 13.2',8),
(16,'Màn hình','6.7 inch AMOLED, FHD+, 120Hz',1),(16,'Chip','MediaTek Dimensity 7050',2),(16,'RAM','8 GB',3),(16,'Bộ nhớ trong','256 GB',4),(16,'Camera sau','64MP + 8MP + 2MP',5),(16,'Camera trước','32 MP',6),(16,'Pin','5000 mAh, sạc nhanh 67W',7),(16,'Hệ điều hành','Android 14, ColorOS 14',8),
(17,'Màn hình','6.7 inch AMOLED cong, FHD+, 120Hz',1),(17,'Chip','MediaTek Dimensity 7050',2),(17,'RAM','8 GB',3),(17,'Bộ nhớ trong','256 GB',4),(17,'Camera sau','64MP + 32MP tele + 8MP',5),(17,'Camera trước','32 MP',6),(17,'Pin','5000 mAh, sạc nhanh 67W',7),(17,'Hệ điều hành','Android 13, ColorOS 13.1',8),
(18,'Màn hình','6.72 inch LCD, FHD+, 90Hz',1),(18,'Chip','MediaTek Dimensity 6020',2),(18,'RAM','8 GB',3),(18,'Bộ nhớ trong','256 GB',4),(18,'Camera sau','50MP + 2MP',5),(18,'Camera trước','8 MP',6),(18,'Pin','5000 mAh, sạc nhanh 33W',7),(18,'Hệ điều hành','Android 13, ColorOS 13.1',8),
(19,'Màn hình','6.72 inch LCD, FHD+, 60Hz',1),(19,'Chip','MediaTek Helio G85',2),(19,'RAM','6 GB',3),(19,'Bộ nhớ trong','128 GB',4),(19,'Camera sau','50MP + 2MP',5),(19,'Camera trước','8 MP',6),(19,'Pin','5000 mAh, sạc nhanh 33W',7),(19,'Hệ điều hành','Android 13, ColorOS 13.1',8),
(20,'Màn hình','6.78 inch LTPO AMOLED, 120Hz',1),(20,'Chip','MediaTek Dimensity 9300',2),(20,'RAM','16 GB',3),(20,'Bộ nhớ trong','512 GB',4),(20,'Camera sau','50MP (1 inch) + 50MP tele ZEISS APO + 50MP',5),(20,'Camera trước','32 MP',6),(20,'Pin','5400 mAh, sạc nhanh 100W',7),(20,'Hệ điều hành','Android 14, Funtouch OS 14',8),
(21,'Màn hình','6.78 inch AMOLED cong, FHD+, 120Hz',1),(21,'Chip','Snapdragon 695 5G',2),(21,'RAM','8 GB',3),(21,'Bộ nhớ trong','256 GB',4),(21,'Camera sau','64MP + 8MP',5),(21,'Camera trước','50 MP AF',6),(21,'Pin','4800 mAh, sạc nhanh 44W',7),(21,'Hệ điều hành','Android 13, Funtouch OS 13',8),
(22,'Màn hình','6.38 inch AMOLED, FHD+, 120Hz',1),(22,'Chip','Snapdragon 685',2),(22,'RAM','8 GB',3),(22,'Bộ nhớ trong','128 GB',4),(22,'Camera sau','50MP + 2MP',5),(22,'Camera trước','16 MP',6),(22,'Pin','5000 mAh, sạc nhanh 80W',7),(22,'Hệ điều hành','Android 13, Funtouch OS 13',8),
(23,'Màn hình','6.64 inch LCD, FHD+, 90Hz',1),(23,'Chip','Snapdragon 680',2),(23,'RAM','8 GB',3),(23,'Bộ nhớ trong','128 GB',4),(23,'Camera sau','50MP + 2MP',5),(23,'Camera trước','16 MP',6),(23,'Pin','5000 mAh, sạc nhanh 44W',7),(23,'Hệ điều hành','Android 13, Funtouch OS 13',8);


-- >>>>> V4__seed_demo_users_coupons.sql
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

