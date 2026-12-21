package com.phonestore.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotNull(message = "Vui lòng chọn thương hiệu")
        Long brandId,

        @NotNull(message = "Vui lòng chọn danh mục")
        Long categoryId,

        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 200, message = "Tên sản phẩm tối đa 200 ký tự")
        String name,

        @Size(max = 220, message = "Slug tối đa 220 ký tự")
        @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$", message = "Slug chỉ gồm chữ thường, số và dấu gạch ngang")
        String slug,

        @NotBlank(message = "Mã SKU không được để trống")
        @Size(max = 50, message = "SKU tối đa 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9-_]+$", message = "SKU chỉ gồm chữ, số, dấu - và _")
        String sku,

        @Size(max = 500, message = "Mô tả ngắn tối đa 500 ký tự")
        String shortDescription,

        String description,

        @NotNull(message = "Giá bán không được để trống")
        @DecimalMin(value = "1000", message = "Giá bán tối thiểu 1.000đ")
        @Digits(integer = 13, fraction = 2, message = "Giá bán không hợp lệ")
        BigDecimal price,

        @DecimalMin(value = "1000", message = "Giá khuyến mãi tối thiểu 1.000đ")
        @Digits(integer = 13, fraction = 2, message = "Giá khuyến mãi không hợp lệ")
        BigDecimal salePrice,

        @NotNull(message = "Số lượng tồn kho không được để trống")
        @Min(value = 0, message = "Số lượng tồn kho không được âm")
        @Max(value = 1000000, message = "Số lượng tồn kho quá lớn")
        Integer stockQuantity,

        @Size(max = 500, message = "URL ảnh đại diện tối đa 500 ký tự")
        String thumbnailUrl,

        Boolean featured,

        Boolean active,

        @Size(max = 10, message = "Tối đa 10 hình ảnh")
        List<@NotBlank(message = "URL hình ảnh không được để trống") @Size(max = 500) String> imageUrls,

        @Size(max = 30, message = "Tối đa 30 thông số kỹ thuật")
        List<@Valid SpecificationRequest> specifications
) {
}
