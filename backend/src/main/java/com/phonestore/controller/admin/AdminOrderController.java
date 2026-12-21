package com.phonestore.controller.admin;

import com.phonestore.dto.request.AdminNoteRequest;
import com.phonestore.dto.request.UpdateOrderStatusRequest;
import com.phonestore.dto.request.UpdatePaymentStatusRequest;
import com.phonestore.dto.response.OrderResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.enums.OrderStatus;
import com.phonestore.entity.enums.PaymentStatus;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final OrderService orderService;

    /** keyword: ma don, ten / SDT nguoi nhan, email khach hang. */
    @GetMapping
    public PageResponse<OrderResponse> search(@RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) OrderStatus status,
                                              @RequestParam(required = false) PaymentStatus paymentStatus,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return orderService.search(keyword, status, paymentStatus, page, size);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orderService.adminDetail(id);
    }

    @PatchMapping("/{id}/status")
    public OrderResponse updateStatus(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                      @Valid @RequestBody UpdateOrderStatusRequest req) {
        return orderService.updateStatus(me.getId(), id, req);
    }

    @PatchMapping("/{id}/payment")
    public OrderResponse updatePayment(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                       @Valid @RequestBody UpdatePaymentStatusRequest req) {
        return orderService.updatePaymentStatus(me.getId(), id, req);
    }

    @PatchMapping("/{id}/note")
    public OrderResponse updateNote(@PathVariable Long id, @Valid @RequestBody AdminNoteRequest req) {
        return orderService.updateAdminNote(id, req);
    }
}
