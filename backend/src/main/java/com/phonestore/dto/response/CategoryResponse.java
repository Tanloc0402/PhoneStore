package com.phonestore.dto.response;

import java.time.LocalDateTime;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        boolean active,
        Long productCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
