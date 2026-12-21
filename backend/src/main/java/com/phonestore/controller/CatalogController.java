package com.phonestore.controller;

import com.phonestore.dto.response.BrandResponse;
import com.phonestore.dto.response.CategoryResponse;
import com.phonestore.dto.response.CouponResponse;
import com.phonestore.service.BrandService;
import com.phonestore.service.CategoryService;
import com.phonestore.service.CouponService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Danh sach thuong hieu, danh muc, ma giam gia dang hoat dong (cong khai). */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {

    private final BrandService brandService;
    private final CategoryService categoryService;
    private final CouponService couponService;

    @GetMapping("/brands")
    public List<BrandResponse> brands() {
        return brandService.listActive();
    }

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return categoryService.listActive();
    }

    @GetMapping("/coupons/available")
    public List<CouponResponse> availableCoupons() {
        return couponService.listAvailable();
    }
}
