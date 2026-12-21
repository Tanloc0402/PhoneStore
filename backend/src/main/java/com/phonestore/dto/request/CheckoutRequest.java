package com.phonestore.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Yeu cau dat hang. Frontend chi gui: dia chi, ma giam gia, ghi chu va (tuy chon) danh sach cart item.
 * KHONG gui gia tien - moi so tien deu do Backend tinh tu du lieu trong DB.
 */
public record CheckoutRequest(
        @NotNull(message = "Vui lòng chọn địa chỉ giao hàng")
        Long addressId,

        @Size(max = 50, message = "Mã giảm giá tối đa 50 ký tự")
        String couponCode,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String customerNote,

        /** Danh sach id cart item muon dat. Null/rong = dat toan bo gio hang. */
        List<Long> cartItemIds
) {
}
