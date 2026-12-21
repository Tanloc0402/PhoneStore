package com.phonestore.dto.response;

import java.math.BigDecimal;

public record AdminUserDetailResponse(
        UserResponse user,
        long orderCount,
        BigDecimal totalSpent,
        long addressCount
) {
}
