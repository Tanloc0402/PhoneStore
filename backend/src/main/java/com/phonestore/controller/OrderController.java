package com.phonestore.controller;

import com.phonestore.dto.request.CancelOrderRequest;
import com.phonestore.dto.request.CheckoutPreviewRequest;
import com.phonestore.dto.request.CheckoutRequest;
import com.phonestore.dto.response.CheckoutPreviewResponse;
import com.phonestore.dto.response.OrderResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.enums.OrderStatus;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Dat hang COD va xem don hang cua chinh khach hang. */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    /** Backend tinh truoc tam tinh / giam gia / phi ship / tong tien cho trang thanh toan. */
    @PostMapping("/preview")
    public CheckoutPreviewResponse preview(@AuthenticationPrincipal CustomUserDetails me,
                                           @Valid @RequestBody CheckoutPreviewRequest req) {
        return orderService.preview(me.getId(), req);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse place(@AuthenticationPrincipal CustomUserDetails me, @Valid @RequestBody CheckoutRequest req) {
        return orderService.placeOrder(me.getId(), req);
    }

    @GetMapping
    public PageResponse<OrderResponse> myOrders(@AuthenticationPrincipal CustomUserDetails me,
                                                @RequestParam(required = false) OrderStatus status,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size) {
        return orderService.myOrders(me.getId(), status, page, size);
    }

    @GetMapping("/{id}")
    public OrderResponse detail(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id) {
        return orderService.myOrderDetail(me.getId(), id);
    }

    @PatchMapping("/{id}/cancel")
    public OrderResponse cancel(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                @Valid @RequestBody(required = false) CancelOrderRequest req) {
        return orderService.cancelMyOrder(me.getId(), id, req);
    }
}
