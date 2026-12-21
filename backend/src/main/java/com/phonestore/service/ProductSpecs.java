package com.phonestore.service;

import com.phonestore.entity.Product;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.Locale;

/** Cac dieu kien loc san pham dong (JPA Specification) - ket hop bang and(). */
public final class ProductSpecs {

    private ProductSpecs() {
    }

    /** Fetch brand + category trong query danh sach de tranh N+1 (bo qua voi query dem). */
    public static Specification<Product> fetchRelations() {
        return (root, query, cb) -> {
            if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
                root.fetch("brand", JoinType.INNER);
                root.fetch("category", JoinType.INNER);
            }
            return cb.conjunction();
        };
    }

    public static Specification<Product> publicVisible() {
        return (root, query, cb) -> cb.and(
                cb.isTrue(root.get("active")),
                cb.isTrue(root.get("brand").get("active")),
                cb.isTrue(root.get("category").get("active")));
    }

    public static Specification<Product> keyword(String keyword) {
        if (keyword == null) return null;
        String like = "%" + keyword.toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("name")), like),
                cb.like(cb.lower(root.get("sku")), like),
                cb.like(cb.lower(root.get("brand").get("name")), like));
    }

    public static Specification<Product> brand(Long brandId) {
        return brandId == null ? null : (root, query, cb) -> cb.equal(root.get("brand").get("id"), brandId);
    }

    public static Specification<Product> category(Long categoryId) {
        return categoryId == null ? null : (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    public static Specification<Product> minPrice(BigDecimal min) {
        return min == null ? null : (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("finalPrice"), min);
    }

    public static Specification<Product> maxPrice(BigDecimal max) {
        return max == null ? null : (root, query, cb) -> cb.lessThanOrEqualTo(root.get("finalPrice"), max);
    }

    public static Specification<Product> featured(Boolean featured) {
        return featured == null ? null : (root, query, cb) -> cb.equal(root.get("featured"), featured);
    }

    public static Specification<Product> active(Boolean active) {
        return active == null ? null : (root, query, cb) -> cb.equal(root.get("active"), active);
    }

    public static Specification<Product> onSale(Boolean onSale) {
        if (onSale == null || !onSale) return null;
        return (root, query, cb) -> cb.and(
                cb.isNotNull(root.get("salePrice")),
                cb.lessThan(root.get("salePrice"), root.get("price")));
    }

    public static Specification<Product> inStock(Boolean inStock) {
        if (inStock == null || !inStock) return null;
        return (root, query, cb) -> cb.greaterThan(root.get("stockQuantity"), 0);
    }
}
