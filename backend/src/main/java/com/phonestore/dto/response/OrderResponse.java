package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderCode,
        Long userId,
        String customerName,
        String customerEmail,
        String recipientName,
        String recipientPhone,
        String shippingAddress,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal shippingFee,
        BigDecimal totalAmount,
        String couponCode,
        String paymentMethod,
        String paymentStatus,
        String orderStatus,
        List<String> nextStatuses,
        boolean cancellable,
        String customerNote,
        String adminNote,
        int totalQuantity,
        LocalDateTime placedAt,
        LocalDateTime updatedAt,
        LocalDateTime completedAt,
        LocalDateTime cancelledAt,
        List<OrderItemResponse> items,
        PaymentResponse payment,
        List<OrderHistoryResponse> histories
) {
}
