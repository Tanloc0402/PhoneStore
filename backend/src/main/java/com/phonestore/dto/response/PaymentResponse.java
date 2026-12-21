package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        String method,
        BigDecimal amount,
        String status,
        LocalDateTime paidAt,
        String note
) {
}
