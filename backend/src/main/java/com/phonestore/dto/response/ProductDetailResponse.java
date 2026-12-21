package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ProductDetailResponse(
        Long id,
        String name,
        String slug,
        String sku,
        String shortDescription,
        String description,
        BigDecimal price,
        BigDecimal salePrice,
        BigDecimal finalPrice,
        int discountPercent,
        int stockQuantity,
        String thumbnailUrl,
        boolean featured,
        boolean active,
        BrandResponse brand,
        CategoryResponse category,
        List<ProductImageResponse> images,
        List<SpecificationResponse> specifications,
        double averageRating,
        long reviewCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
