package com.phonestore.mapper;

import com.phonestore.dto.response.*;
import com.phonestore.entity.*;

import java.util.List;

/** Chuyen doi Entity -> DTO cho thuong hieu, danh muc, san pham. */
public final class CatalogMapper {

    private CatalogMapper() {
    }

    public static BrandResponse toBrand(Brand b, Long productCount) {
        return new BrandResponse(b.getId(), b.getName(), b.getSlug(), b.getLogoUrl(), b.getDescription(),
                b.isActive(), productCount, b.getCreatedAt(), b.getUpdatedAt());
    }

    public static CategoryResponse toCategory(Category c, Long productCount) {
        return new CategoryResponse(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.isActive(),
                productCount, c.getCreatedAt(), c.getUpdatedAt());
    }

    public static ProductSummaryResponse toSummary(Product p) {
        return new ProductSummaryResponse(p.getId(), p.getName(), p.getSlug(), p.getSku(), p.getShortDescription(),
                p.getPrice(), p.getSalePrice(), p.getSellingPrice(), p.getDiscountPercent(), p.getStockQuantity(),
                p.getThumbnailUrl(), p.isFeatured(), p.isActive(),
                p.getBrand().getId(), p.getBrand().getName(),
                p.getCategory().getId(), p.getCategory().getName(),
                p.getCreatedAt(), p.getUpdatedAt());
    }

    public static ProductDetailResponse toDetail(Product p, double avgRating, long reviewCount) {
        List<ProductImageResponse> images = p.getImages().stream()
                .map(i -> new ProductImageResponse(i.getId(), i.getImageUrl(), i.getSortOrder()))
                .toList();
        List<SpecificationResponse> specs = p.getSpecifications().stream()
                .map(s -> new SpecificationResponse(s.getId(), s.getSpecName(), s.getSpecValue(), s.getSortOrder()))
                .toList();
        return new ProductDetailResponse(p.getId(), p.getName(), p.getSlug(), p.getSku(), p.getShortDescription(),
                p.getDescription(), p.getPrice(), p.getSalePrice(), p.getSellingPrice(), p.getDiscountPercent(),
                p.getStockQuantity(), p.getThumbnailUrl(), p.isFeatured(), p.isActive(),
                toBrand(p.getBrand(), null), toCategory(p.getCategory(), null),
                images, specs, avgRating, reviewCount, p.getCreatedAt(), p.getUpdatedAt());
    }
}
