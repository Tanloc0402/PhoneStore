package com.phonestore.controller.admin;

import com.phonestore.dto.request.ProductRequest;
import com.phonestore.dto.request.StockUpdateRequest;
import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.*;
import com.phonestore.service.FileStorageService;
import com.phonestore.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;

/** Quan ly san pham (chi ADMIN - /api/admin/** duoc bao ve trong SecurityConfig). */
@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminProductController {

    private final ProductService productService;
    private final FileStorageService fileStorageService;

    @GetMapping
    public PageResponse<ProductSummaryResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean onSale,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        var filter = new ProductService.ProductFilter(keyword, brandId, categoryId, minPrice, maxPrice,
                featured, onSale, null, active, sort);
        return productService.searchAdmin(filter, page, size);
    }

    @GetMapping("/{id}")
    public ProductDetailResponse get(@PathVariable Long id) {
        return productService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDetailResponse create(@Valid @RequestBody ProductRequest req) {
        return productService.create(req);
    }

    @PutMapping("/{id}")
    public ProductDetailResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return productService.update(id, req);
    }

    @PatchMapping("/{id}/stock")
    public ProductSummaryResponse updateStock(@PathVariable Long id, @Valid @RequestBody StockUpdateRequest req) {
        return productService.updateStock(id, req.stockQuantity());
    }

    @PatchMapping("/{id}/featured")
    public ProductSummaryResponse setFeatured(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return productService.setFeatured(id, req.value());
    }

    @PatchMapping("/{id}/active")
    public ProductSummaryResponse setActive(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return productService.setActive(id, req.value());
    }

    @DeleteMapping("/{id}")
    public MessageResponse delete(@PathVariable Long id) {
        return new MessageResponse(productService.delete(id));
    }

    /** Tai anh san pham len server, tra ve URL de gan vao imageUrls / thumbnailUrl. */
    @PostMapping(value = "/upload-image", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public UploadResponse upload(@RequestParam("file") MultipartFile file) {
        return fileStorageService.storeProductImage(file);
    }
}
