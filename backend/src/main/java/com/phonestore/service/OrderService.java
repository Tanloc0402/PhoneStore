package com.phonestore.service;

import com.phonestore.config.AppProperties;
import com.phonestore.dto.request.*;
import com.phonestore.dto.response.CartItemResponse;
import com.phonestore.dto.response.CheckoutPreviewResponse;
import com.phonestore.dto.response.OrderResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.*;
import com.phonestore.entity.enums.OrderStatus;
import com.phonestore.entity.enums.PaymentMethod;
import com.phonestore.entity.enums.PaymentStatus;
import com.phonestore.exception.ApiException;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.OrderMapper;
import com.phonestore.repository.*;
import com.phonestore.util.OrderCodeGenerator;
import com.phonestore.util.PageUtil;
import com.phonestore.util.StringUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Nghiep vu don hang COD.
 *
 * Nguyen tac an toan:
 *  1. Moi so tien (don gia, giam gia, phi ship, tong) do Backend tinh tu DB - khong tin du lieu tien tu Frontend.
 *  2. Khi dat hang: khoa ghi (SELECT ... FOR UPDATE) cac dong san pham -> kiem tra ton kho -> tru kho
 *     trong cung 1 transaction, nen 2 khach dat cung luc khong the vuot ton kho.
 *  3. Khi huy: khoa dong don hang; chi chuyen sang CANCELLED tu PENDING/CONFIRMED.
 *     CANCELLED la trang thai ket thuc nen kho chi duoc hoan dung 1 lan.
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final AddressService addressService;
    private final AppProperties props;
    private final EntityManager entityManager;

    /** Ket qua tinh tien. */
    public record PriceBreakdown(BigDecimal subtotal, BigDecimal discount, BigDecimal shippingFee, BigDecimal total) {
    }

    // ===================== TINH TIEN =====================

    /** Phi giao hang: mien phi neu (tam tinh - giam gia) dat nguong, nguoc lai tinh phi co dinh. */
    public BigDecimal calculateShippingFee(BigDecimal amountAfterDiscount) {
        if (amountAfterDiscount.compareTo(props.order().freeShippingThreshold()) >= 0) {
            return BigDecimal.ZERO;
        }
        return props.order().shippingFee();
    }

    public PriceBreakdown calculate(BigDecimal subtotal, Coupon coupon) {
        BigDecimal discount = coupon == null ? BigDecimal.ZERO : CouponService.calculateDiscount(coupon, subtotal);
        BigDecimal afterDiscount = subtotal.subtract(discount);
        BigDecimal shipping = calculateShippingFee(afterDiscount);
        return new PriceBreakdown(subtotal, discount, shipping, afterDiscount.add(shipping));
    }

    // ===================== KHACH HANG =====================

    /** Xem truoc tien don hang (trang thanh toan). Khong thay doi du lieu. */
    @Transactional(readOnly = true)
    public CheckoutPreviewResponse preview(Long userId, CheckoutPreviewRequest req) {
        List<CartItem> items = selectCartItems(userId, req.cartItemIds());
        List<CartItemResponse> itemResponses = items.stream().map(CartService::toItemResponse).toList();
        BigDecimal subtotal = itemResponses.stream().map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int qty = itemResponses.stream().mapToInt(CartItemResponse::quantity).sum();

        String code = StringUtil.blankToNull(req.couponCode());
        Coupon coupon = null;
        String couponMessage = null;
        if (code != null) {
            Optional<Coupon> found = couponRepository.findByCodeIgnoreCase(code);
            if (found.isEmpty()) {
                couponMessage = "Mã giảm giá không tồn tại";
            } else {
                try {
                    CouponService.validate(found.get(), subtotal, LocalDateTime.now());
                    coupon = found.get();
                    couponMessage = "Áp dụng mã giảm giá thành công";
                } catch (BadRequestException e) {
                    couponMessage = e.getMessage();
                }
            }
        }
        PriceBreakdown price = calculate(subtotal, coupon);
        return new CheckoutPreviewResponse(itemResponses, qty, price.subtotal(), price.discount(),
                price.shippingFee(), price.total(), coupon == null ? code : coupon.getCode(), coupon != null,
                couponMessage, props.order().freeShippingThreshold());
    }

    /** Dat hang COD - toan bo quy trinh trong 1 transaction. */
    @Transactional
    public OrderResponse placeOrder(Long userId, CheckoutRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));

        // 1. Lay cac san pham duoc chon trong gio hang cua chinh khach hang
        List<CartItem> cartItems = selectCartItems(userId, req.cartItemIds());
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Giỏ hàng trống, vui lòng chọn sản phẩm trước khi đặt hàng");
        }

        // 2. Dia chi giao hang phai thuoc ve khach hang
        Address address = addressService.findOwned(userId, req.addressId());

        // 3. Khoa ghi cac dong san pham (theo thu tu id) va kiem tra ton kho
        Set<Long> productIds = cartItems.stream().map(ci -> ci.getProduct().getId()).collect(Collectors.toCollection(TreeSet::new));
        Map<Long, Product> locked = lockProducts(productIds);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cartItems) {
            Product p = locked.get(ci.getProduct().getId());
            if (p == null || !CartService.isSellable(p)) {
                throw new BadRequestException("Sản phẩm \"" + ci.getProduct().getName() + "\" đã ngừng kinh doanh");
            }
            if (p.getStockQuantity() < ci.getQuantity()) {
                throw new BadRequestException("Sản phẩm \"" + p.getName() + "\" chỉ còn " + p.getStockQuantity()
                        + " chiếc, không đủ số lượng bạn đặt (" + ci.getQuantity() + ")");
            }
            subtotal = subtotal.add(p.getSellingPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
        }

        // 4. Ma giam gia (khoa dong coupon de dem luot dung chinh xac)
        Coupon coupon = null;
        String code = StringUtil.blankToNull(req.couponCode());
        if (code != null) {
            coupon = couponRepository.findByCodeForUpdate(code)
                    .orElseThrow(() -> new BadRequestException("Mã giảm giá không tồn tại"));
            CouponService.validate(coupon, subtotal, LocalDateTime.now());
            coupon.setUsedCount(coupon.getUsedCount() + 1);
        }

        // 5. Tinh tien
        PriceBreakdown price = calculate(subtotal, coupon);

        // 6. Tao don hang (snapshot thong tin giao hang)
        Order order = new Order();
        order.setOrderCode(generateUniqueCode());
        order.setUser(user);
        order.setAddress(address);
        order.setCoupon(coupon);
        order.setRecipientName(address.getRecipientName());
        order.setRecipientPhone(address.getPhone());
        order.setShippingAddress(address.getFullAddress());
        order.setSubtotal(price.subtotal());
        order.setDiscountAmount(price.discount());
        order.setShippingFee(price.shippingFee());
        order.setTotalAmount(price.total());
        order.setPaymentMethod(PaymentMethod.COD);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setOrderStatus(OrderStatus.PENDING);
        order.setCustomerNote(StringUtil.blankToNull(req.customerNote()));

        // 7. Chi tiet don hang + tru ton kho
        for (CartItem ci : cartItems) {
            Product p = locked.get(ci.getProduct().getId());
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(p);
            oi.setProductName(p.getName());
            oi.setProductSku(p.getSku());
            oi.setThumbnailUrl(p.getThumbnailUrl());
            oi.setUnitPrice(p.getSellingPrice());
            oi.setQuantity(ci.getQuantity());
            oi.setLineTotal(p.getSellingPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
            order.getItems().add(oi);
            p.setStockQuantity(p.getStockQuantity() - ci.getQuantity());
        }

        // 8. Ban ghi thanh toan COD
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setMethod(PaymentMethod.COD);
        payment.setAmount(price.total());
        payment.setStatus(PaymentStatus.UNPAID);
        order.setPayment(payment);

        addHistory(order, null, OrderStatus.PENDING, "Khách hàng đặt hàng", user);
        orderRepository.save(order);

        // 9. Xoa cac san pham da dat khoi gio hang
        for (CartItem ci : cartItems) {
            ci.getCart().getItems().remove(ci);
            cartItemRepository.delete(ci);
        }
        return OrderMapper.toResponse(order, true);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> myOrders(Long userId, OrderStatus status, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "placedAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(orderRepository.findByUser(userId, status, pageable), o -> OrderMapper.toListItem(o, true));
    }

    /** Khach hang chi xem duoc don cua minh; don cua nguoi khac tra 404 (khong lo su ton tai). */
    @Transactional(readOnly = true)
    public OrderResponse myOrderDetail(Long userId, Long orderId) {
        Order o = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        return OrderMapper.toResponse(o, true);
    }

    @Transactional
    public OrderResponse cancelMyOrder(Long userId, Long orderId, CancelOrderRequest req) {
        // Khoa dong don hang ngay lan doc dau tien, sau do kiem tra quyen so huu
        Order o = lockOrder(orderId);
        if (!o.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Không tìm thấy đơn hàng");
        }
        if (o.getOrderStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Chỉ có thể hủy đơn hàng đang chờ xác nhận");
        }
        String reason = StringUtil.blankToNull(req == null ? null : req.reason());
        cancel(o, "Khách hàng hủy đơn" + (reason != null ? ": " + reason : ""), o.getUser());
        return OrderMapper.toResponse(o, true);
    }

    // ===================== ADMIN =====================

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> search(String keyword, OrderStatus status, PaymentStatus paymentStatus,
                                              int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "placedAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(orderRepository.search(StringUtil.blankToNull(keyword), status, paymentStatus, pageable),
                o -> OrderMapper.toListItem(o, false));
    }

    @Transactional(readOnly = true)
    public OrderResponse adminDetail(Long orderId) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        return OrderMapper.toResponse(o, false);
    }

    @Transactional
    public OrderResponse updateStatus(Long adminId, Long orderId, UpdateOrderStatusRequest req) {
        Order o = lockOrder(orderId);
        User admin = userRepository.getReferenceById(adminId);
        OrderStatus from = o.getOrderStatus();
        OrderStatus to = req.status();
        if (from == to) {
            throw new BadRequestException("Đơn hàng đã ở trạng thái " + to.name());
        }
        if (!from.canTransitionTo(to)) {
            throw new BadRequestException("Không thể chuyển đơn hàng từ " + from.name() + " sang " + to.name());
        }
        String note = StringUtil.blankToNull(req.note());
        switch (to) {
            case CANCELLED -> cancel(o, note != null ? note : "Quản trị viên hủy đơn", admin);
            case COMPLETED -> {
                if (o.getPaymentStatus() != PaymentStatus.PAID) {
                    throw new BadRequestException("Cần xác nhận đã thu tiền COD trước khi hoàn tất đơn hàng");
                }
                o.setOrderStatus(OrderStatus.COMPLETED);
                o.setCompletedAt(LocalDateTime.now());
                addHistory(o, from, to, note != null ? note : "Giao hàng thành công", admin);
            }
            default -> {
                o.setOrderStatus(to);
                addHistory(o, from, to, note != null ? note : defaultNote(to), admin);
            }
        }
        return OrderMapper.toResponse(o, false);
    }

    /**
     * Cap nhat trang thai thanh toan COD.
     * - PAID: chi khi don dang giao (SHIPPING) - shipper da thu tien.
     * - UNPAID: hoan tac khi nhap nham, chi khi don van dang giao.
     */
    @Transactional
    public OrderResponse updatePaymentStatus(Long adminId, Long orderId, UpdatePaymentStatusRequest req) {
        Order o = lockOrder(orderId);
        User admin = userRepository.getReferenceById(adminId);
        PaymentStatus target = req.status();
        if (target == PaymentStatus.CANCELLED) {
            throw new BadRequestException("Trạng thái thanh toán CANCELLED được cập nhật tự động khi hủy đơn");
        }
        if (o.getPaymentStatus() == target) {
            throw new BadRequestException("Thanh toán đã ở trạng thái " + target.name());
        }
        if (o.getOrderStatus() != OrderStatus.SHIPPING) {
            throw new BadRequestException("Chỉ cập nhật thanh toán COD khi đơn hàng đang giao (SHIPPING)");
        }
        Payment payment = o.getPayment();
        o.setPaymentStatus(target);
        payment.setStatus(target);
        payment.setPaidAt(target == PaymentStatus.PAID ? LocalDateTime.now() : null);
        String note = StringUtil.blankToNull(req.note());
        payment.setNote(note != null ? note
                : (target == PaymentStatus.PAID ? "Đã thu tiền COD - xác nhận bởi " + admin.getFullName() : "Hoàn tác thu tiền"));
        return OrderMapper.toResponse(o, false);
    }

    @Transactional
    public OrderResponse updateAdminNote(Long orderId, AdminNoteRequest req) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        o.setAdminNote(StringUtil.blankToNull(req.adminNote()));
        return OrderMapper.toResponse(o, false);
    }

    // ===================== HELPER =====================

    /** Huy don: hoan kho, tra lai luot dung coupon, huy thanh toan. Goi khi da khoa dong don hang. */
    private void cancel(Order o, String note, User by) {
        OrderStatus from = o.getOrderStatus();
        if (from != OrderStatus.PENDING && from != OrderStatus.CONFIRMED) {
            throw new BadRequestException("Không thể hủy đơn hàng ở trạng thái " + from.name());
        }
        // Hoan kho - khoa ghi san pham de cong ton kho chinh xac
        Set<Long> ids = o.getItems().stream().filter(i -> i.getProduct() != null)
                .map(i -> i.getProduct().getId()).collect(Collectors.toCollection(TreeSet::new));
        if (!ids.isEmpty()) {
            Map<Long, Product> locked = lockProducts(ids);
            for (OrderItem item : o.getItems()) {
                if (item.getProduct() == null) continue;
                Product p = locked.get(item.getProduct().getId());
                if (p != null) {
                    p.setStockQuantity(p.getStockQuantity() + item.getQuantity());
                }
            }
        }
        // Tra lai luot su dung ma giam gia
        if (o.getCoupon() != null) {
            couponRepository.findByIdForUpdate(o.getCoupon().getId())
                    .ifPresent(c -> c.setUsedCount(Math.max(0, c.getUsedCount() - 1)));
        }
        o.setOrderStatus(OrderStatus.CANCELLED);
        o.setCancelledAt(LocalDateTime.now());
        o.setPaymentStatus(PaymentStatus.CANCELLED);
        if (o.getPayment() != null) {
            o.getPayment().setStatus(PaymentStatus.CANCELLED);
        }
        addHistory(o, from, OrderStatus.CANCELLED, note, by);
    }

    /**
     * Khoa ghi cac san pham theo thu tu id va doc lai trang thai moi nhat tu DB.
     * Can refresh vi san pham co the da nam trong persistence context (nap qua gio hang)
     * - khi do Hibernate tra ve instance cu ma khong cap nhat ton kho.
     */
    private Map<Long, Product> lockProducts(Set<Long> sortedIds) {
        Map<Long, Product> result = new LinkedHashMap<>();
        for (Product p : productRepository.findAllByIdForUpdate(sortedIds)) {
            entityManager.refresh(p, LockModeType.PESSIMISTIC_WRITE);
            result.put(p.getId(), p);
        }
        return result;
    }

    /** Khoa dong don hang (SELECT ... FOR UPDATE). Phai la lan nap don hang dau tien trong transaction. */
    private Order lockOrder(Long orderId) {
        return orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
    }

    private List<CartItem> selectCartItems(Long userId, List<Long> cartItemIds) {
        List<CartItem> all = cartItemRepository.findAllByUserId(userId);
        if (cartItemIds == null || cartItemIds.isEmpty()) {
            return all;
        }
        Set<Long> wanted = new HashSet<>(cartItemIds);
        List<CartItem> selected = all.stream().filter(ci -> wanted.contains(ci.getId())).toList();
        if (selected.size() != wanted.size()) {
            throw new BadRequestException("Một số sản phẩm đã chọn không còn trong giỏ hàng, vui lòng tải lại trang");
        }
        return selected;
    }

    private void addHistory(Order o, OrderStatus from, OrderStatus to, String note, User by) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(o);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setNote(note);
        h.setChangedBy(by);
        h.setChangedAt(LocalDateTime.now());
        o.getHistories().add(h);
    }

    private String generateUniqueCode() {
        for (int i = 0; i < 10; i++) {
            String code = OrderCodeGenerator.generate();
            if (!orderRepository.existsByOrderCode(code)) {
                return code;
            }
        }
        throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR, "Không thể tạo mã đơn hàng");
    }

    private static String defaultNote(OrderStatus to) {
        return switch (to) {
            case CONFIRMED -> "Đơn hàng đã được xác nhận";
            case SHIPPING -> "Đơn hàng đang được giao";
            default -> null;
        };
    }
}
