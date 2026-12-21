package com.phonestore.dto.request;

import jakarta.validation.constraints.Size;

import java.util.List;

public record CheckoutPreviewRequest(
        @Size(max = 50, message = "Mã giảm giá tối đa 50 ký tự")
        String couponCode,

        List<Long> cartItemIds
) {
}
