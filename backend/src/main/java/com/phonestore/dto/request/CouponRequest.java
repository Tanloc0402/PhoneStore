package com.phonestore.dto.request;

import com.phonestore.entity.enums.DiscountType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponRequest(
        @NotBlank(message = "Mã giảm giá không được để trống")
        @Size(min = 3, max = 50, message = "Mã giảm giá từ 3 đến 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Mã chỉ gồm chữ, số, dấu - và _")
        String code,

        @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
        String description,

        @NotNull(message = "Vui lòng chọn loại giảm giá")
        DiscountType discountType,

        @NotNull(message = "Giá trị giảm không được để trống")
        @DecimalMin(value = "0.01", message = "Giá trị giảm phải lớn hơn 0")
        @Digits(integer = 13, fraction = 2)
        BigDecimal discountValue,

        @DecimalMin(value = "0.01", message = "Mức giảm tối đa phải lớn hơn 0")
        @Digits(integer = 13, fraction = 2)
        BigDecimal maxDiscountAmount,

        @NotNull(message = "Giá trị đơn tối thiểu không được để trống")
        @DecimalMin(value = "0", message = "Giá trị đơn tối thiểu không được âm")
        @Digits(integer = 13, fraction = 2)
        BigDecimal minOrderValue,

        @Min(value = 1, message = "Giới hạn lượt dùng tối thiểu là 1")
        Integer usageLimit,

        @NotNull(message = "Ngày bắt đầu không được để trống")
        LocalDateTime startDate,

        @NotNull(message = "Ngày kết thúc không được để trống")
        LocalDateTime endDate,

        Boolean active
) {
}
