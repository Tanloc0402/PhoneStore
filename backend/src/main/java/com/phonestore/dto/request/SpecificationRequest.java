package com.phonestore.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SpecificationRequest(
        @NotBlank(message = "Tên thông số không được để trống")
        @Size(max = 100, message = "Tên thông số tối đa 100 ký tự")
        String name,

        @NotBlank(message = "Giá trị thông số không được để trống")
        @Size(max = 500, message = "Giá trị thông số tối đa 500 ký tự")
        String value
) {
}
