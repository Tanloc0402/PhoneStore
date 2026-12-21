package com.phonestore.controller.admin;

import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.AdminUserDetailResponse;
import com.phonestore.dto.response.OrderResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.dto.response.UserResponse;
import com.phonestore.entity.enums.RoleName;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public PageResponse<UserResponse> search(@RequestParam(required = false) String keyword,
                                             @RequestParam(required = false) RoleName role,
                                             @RequestParam(required = false) Boolean active,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "10") int size) {
        return userService.search(keyword, role, active, page, size);
    }

    @GetMapping("/{id}")
    public AdminUserDetailResponse get(@PathVariable Long id) {
        return userService.getDetail(id);
    }

    @GetMapping("/{id}/orders")
    public PageResponse<OrderResponse> orders(@PathVariable Long id,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return userService.getUserOrders(id, page, size);
    }

    /** Khoa (value=false) / mo khoa (value=true). Khong the khoa chinh minh hoac tai khoan ADMIN. */
    @PatchMapping("/{id}/active")
    public UserResponse setActive(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                  @Valid @RequestBody ToggleRequest req) {
        return userService.setActive(me.getId(), id, req.value());
    }
}
