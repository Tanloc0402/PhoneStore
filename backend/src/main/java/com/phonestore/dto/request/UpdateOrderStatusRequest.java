package com.phonestore.dto.request;

import com.phonestore.entity.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateOrderStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái mới")
        OrderStatus status,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String note
) {
}
