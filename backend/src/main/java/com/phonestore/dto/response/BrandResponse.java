package com.phonestore.dto.response;

import java.time.LocalDateTime;

public record BrandResponse(
        Long id,
        String name,
        String slug,
        String logoUrl,
        String description,
        boolean active,
        Long productCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
