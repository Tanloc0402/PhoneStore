package com.phonestore.dto.response;

import java.time.LocalDateTime;

/** Thong tin nguoi dung tra ve cho client - KHONG bao gio chua password_hash. */
public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String avatarUrl,
        String role,
        boolean active,
        LocalDateTime createdAt
) {
}
