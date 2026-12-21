package com.phonestore.mapper;

import com.phonestore.dto.response.*;
import com.phonestore.entity.*;
import com.phonestore.entity.enums.OrderStatus;

import java.util.List;

public final class OrderMapper {

    private OrderMapper() {
    }

    /**
     * @param forCustomer true: khong tra admin_note va nextStatuses (chi admin moi can).
     */
    public static OrderResponse toResponse(Order o, boolean forCustomer) {
        List<OrderItemResponse> items = o.getItems().stream().map(OrderMapper::toItem).toList();
        int totalQty = o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
        Payment p = o.getPayment();
        PaymentResponse payment = p == null ? null
                : new PaymentResponse(p.getId(), p.getMethod().name(), p.getAmount(), p.getStatus().name(),
                p.getPaidAt(), forCustomer ? null : p.getNote());
        List<OrderHistoryResponse> histories = o.getHistories().stream()
                .map(h -> new OrderHistoryResponse(
                        h.getFromStatus() == null ? null : h.getFromStatus().name(),
                        h.getToStatus().name(),
                        h.getNote(),
                        h.getChangedBy() == null ? null : h.getChangedBy().getFullName(),
                        h.getChangedAt()))
                .toList();
        List<String> next = forCustomer ? List.of()
                : o.getOrderStatus().nextStatuses().stream().map(Enum::name).sorted(
                (a, b) -> OrderStatus.valueOf(a).ordinal() - OrderStatus.valueOf(b).ordinal()).toList();
        return new OrderResponse(o.getId(), o.getOrderCode(),
                o.getUser().getId(), o.getUser().getFullName(), o.getUser().getEmail(),
                o.getRecipientName(), o.getRecipientPhone(), o.getShippingAddress(),
                o.getSubtotal(), o.getDiscountAmount(), o.getShippingFee(), o.getTotalAmount(),
                o.getCoupon() == null ? null : o.getCoupon().getCode(),
                o.getPaymentMethod().name(), o.getPaymentStatus().name(), o.getOrderStatus().name(),
                next, o.getOrderStatus() == OrderStatus.PENDING,
                o.getCustomerNote(), forCustomer ? null : o.getAdminNote(), totalQty,
                o.getPlacedAt(), o.getUpdatedAt(), o.getCompletedAt(), o.getCancelledAt(),
                items, payment, histories);
    }

    /** Ban rut gon cho danh sach (khong kem lich su trang thai). */
    public static OrderResponse toListItem(Order o, boolean forCustomer) {
        OrderResponse full = toResponse(o, forCustomer);
        return new OrderResponse(full.id(), full.orderCode(), full.userId(), full.customerName(), full.customerEmail(),
                full.recipientName(), full.recipientPhone(), full.shippingAddress(), full.subtotal(),
                full.discountAmount(), full.shippingFee(), full.totalAmount(), full.couponCode(),
                full.paymentMethod(), full.paymentStatus(), full.orderStatus(), full.nextStatuses(),
                full.cancellable(), full.customerNote(), full.adminNote(), full.totalQuantity(),
                full.placedAt(), full.updatedAt(), full.completedAt(), full.cancelledAt(),
                full.items(), full.payment(), List.of());
    }

    public static OrderItemResponse toItem(OrderItem i) {
        Product p = i.getProduct();
        return new OrderItemResponse(i.getId(), p == null ? null : p.getId(), i.getProductName(), i.getProductSku(),
                p == null ? null : p.getSlug(), i.getThumbnailUrl(), i.getUnitPrice(), i.getQuantity(), i.getLineTotal());
    }
}
