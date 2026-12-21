package com.phonestore.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @NotBlank(message = "Tên người nhận không được để trống")
        @Size(max = 100, message = "Tên người nhận tối đa 100 ký tự")
        String recipientName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^0\\d{9,10}$", message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số")
        String phone,

        @NotBlank(message = "Tỉnh/Thành phố không được để trống")
        @Size(max = 100)
        String province,

        @NotBlank(message = "Quận/Huyện không được để trống")
        @Size(max = 100)
        String district,

        @NotBlank(message = "Phường/Xã không được để trống")
        @Size(max = 100)
        String ward,

        @NotBlank(message = "Địa chỉ cụ thể không được để trống")
        @Size(max = 255, message = "Địa chỉ cụ thể tối đa 255 ký tự")
        String streetAddress,

        Boolean isDefault
) {
}
