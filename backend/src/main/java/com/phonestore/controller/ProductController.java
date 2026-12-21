package com.phonestore.controller;

import com.phonestore.dto.response.PageResponse;
import com.phonestore.dto.response.ProductDetailResponse;
import com.phonestore.dto.response.ProductReviewsResponse;
import com.phonestore.dto.response.ProductSummaryResponse;
import com.phonestore.service.ProductService;
import com.phonestore.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/** API san pham cong khai (khong can dang nhap). */
@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;
    private final ReviewService reviewService;

    /**
     * Tim kiem / loc / sap xep / phan trang.
     * sort: newest (mac dinh), price_asc, price_desc, name_asc, featured
     */
    @GetMapping
    public PageResponse<ProductSummaryResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean onSale,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        var filter = new ProductService.ProductFilter(keyword, brandId, categoryId, minPrice, maxPrice,
                featured, onSale, inStock, null, sort);
        return productService.searchPublic(filter, page, size);
    }

    @GetMapping("/{id:\\d+}")
    public ProductDetailResponse getById(@PathVariable Long id) {
        return productService.getPublicById(id);
    }

    @GetMapping("/slug/{slug}")
    public ProductDetailResponse getBySlug(@PathVariable String slug) {
        return productService.getPublicBySlug(slug);
    }

    @GetMapping("/{id:\\d+}/related")
    public List<ProductSummaryResponse> related(@PathVariable Long id,
                                                @RequestParam(defaultValue = "4") int limit) {
        return productService.related(id, limit);
    }

    @GetMapping("/{id:\\d+}/reviews")
    public ProductReviewsResponse reviews(@PathVariable Long id,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "5") int size) {
        return reviewService.productReviews(id, page, size);
    }
}
