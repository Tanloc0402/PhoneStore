package com.phonestore.dto.request;

import com.phonestore.entity.enums.PaymentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdatePaymentStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái thanh toán")
        PaymentStatus status,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String note
) {
}
