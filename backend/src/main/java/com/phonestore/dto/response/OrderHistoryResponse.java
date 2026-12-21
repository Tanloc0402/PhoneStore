package com.phonestore.dto.response;

import java.time.LocalDateTime;

public record OrderHistoryResponse(
        String fromStatus,
        String toStatus,
        String note,
        String changedBy,
        LocalDateTime changedAt
) {
}
