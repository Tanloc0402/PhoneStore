package com.phonestore.dto.response;

import java.math.BigDecimal;

public record CartItemResponse(
        Long id,
        Long productId,
        String productName,
        String productSlug,
        String brandName,
        String thumbnailUrl,
        BigDecimal originalPrice,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal,
        int stockQuantity,
        boolean available,
        String warning
) {
}
