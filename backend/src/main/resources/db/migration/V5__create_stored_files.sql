-- =====================================================================
-- V5: Luu anh do admin upload trong database thay vi o dia cua may chu.
-- Ly do: hosting mien phi (Render Free) khong co o dia ben vung - file ghi
-- vao o dia se mat khi service ngu / redeploy. Luu trong DB thi anh ton tai
-- cung du lieu. Chi THEM bang moi, khong sua bang / du lieu cu.
-- Tuong thich MySQL 8+ va TiDB (MEDIUMBLOB <= 16MB; ung dung gioi han 5MB/anh).
-- =====================================================================
CREATE TABLE stored_files (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    file_name    VARCHAR(100) NOT NULL,
    content_type VARCHAR(50)  NOT NULL,
    size_bytes   BIGINT       NOT NULL,
    data         MEDIUMBLOB   NOT NULL,
    created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_stored_files_name UNIQUE (file_name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
