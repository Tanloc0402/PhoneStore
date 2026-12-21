package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.util.List;

/** Ket qua tinh tien do Backend thuc hien (dung de hien thi truoc khi dat hang). */
public record CheckoutPreviewResponse(
        List<CartItemResponse> items,
        int totalQuantity,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal shippingFee,
        BigDecimal totalAmount,
        String couponCode,
        boolean couponApplied,
        String couponMessage,
        BigDecimal freeShippingThreshold
) {
}
