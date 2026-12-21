package com.phonestore.dto.response;

import java.time.LocalDateTime;

public record ReviewResponse(
        Long id,
        Long productId,
        String productName,
        String productSlug,
        Long userId,
        String userName,
        String userAvatar,
        int rating,
        String comment,
        boolean visible,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
