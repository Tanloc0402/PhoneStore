package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductSummaryResponse(
        Long id,
        String name,
        String slug,
        String sku,
        String shortDescription,
        BigDecimal price,
        BigDecimal salePrice,
        BigDecimal finalPrice,
        int discountPercent,
        int stockQuantity,
        String thumbnailUrl,
        boolean featured,
        boolean active,
        Long brandId,
        String brandName,
        Long categoryId,
        String categoryName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
