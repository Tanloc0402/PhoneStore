package com.phonestore.controller.admin;

import com.phonestore.dto.request.CouponRequest;
import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.CouponResponse;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.service.CouponService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/coupons")
@RequiredArgsConstructor
public class AdminCouponController {

    private final CouponService couponService;

    @GetMapping
    public PageResponse<CouponResponse> search(@RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) Boolean active,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return couponService.search(keyword, active, page, size);
    }

    @GetMapping("/{id}")
    public CouponResponse get(@PathVariable Long id) {
        return couponService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CouponResponse create(@Valid @RequestBody CouponRequest req) {
        return couponService.create(req);
    }

    @PutMapping("/{id}")
    public CouponResponse update(@PathVariable Long id, @Valid @RequestBody CouponRequest req) {
        return couponService.update(id, req);
    }

    @PatchMapping("/{id}/active")
    public CouponResponse setActive(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return couponService.setActive(id, req.value());
    }

    @DeleteMapping("/{id}")
    public MessageResponse delete(@PathVariable Long id) {
        couponService.delete(id);
        return new MessageResponse("Đã xóa mã giảm giá");
    }
}
