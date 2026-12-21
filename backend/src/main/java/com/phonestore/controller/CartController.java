package com.phonestore.controller;

import com.phonestore.dto.request.CartItemRequest;
import com.phonestore.dto.request.UpdateCartItemRequest;
import com.phonestore.dto.response.CartResponse;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Gio hang cua khach hang dang dang nhap (chi CUSTOMER - cau hinh trong SecurityConfig). */
@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public CartResponse get(@AuthenticationPrincipal CustomUserDetails me) {
        return cartService.getCart(me.getId());
    }

    @PostMapping("/items")
    public CartResponse add(@AuthenticationPrincipal CustomUserDetails me, @Valid @RequestBody CartItemRequest req) {
        return cartService.addItem(me.getId(), req);
    }

    @PutMapping("/items/{itemId}")
    public CartResponse update(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long itemId,
                               @Valid @RequestBody UpdateCartItemRequest req) {
        return cartService.updateItem(me.getId(), itemId, req);
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse remove(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long itemId) {
        return cartService.removeItem(me.getId(), itemId);
    }

    @DeleteMapping
    public CartResponse clear(@AuthenticationPrincipal CustomUserDetails me) {
        return cartService.clear(me.getId());
    }
}
