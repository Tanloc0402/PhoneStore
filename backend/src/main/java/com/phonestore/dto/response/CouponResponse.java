package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponResponse(
        Long id,
        String code,
        String description,
        String discountType,
        BigDecimal discountValue,
        BigDecimal maxDiscountAmount,
        BigDecimal minOrderValue,
        Integer usageLimit,
        int usedCount,
        LocalDateTime startDate,
        LocalDateTime endDate,
        boolean active,
        String state,
        LocalDateTime createdAt
) {
}
