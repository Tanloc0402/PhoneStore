package com.phonestore.service;

import com.phonestore.dto.request.CouponRequest;
import com.phonestore.dto.response.CouponResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.Coupon;
import com.phonestore.entity.enums.DiscountType;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CommonMapper;
import com.phonestore.repository.CouponRepository;
import com.phonestore.repository.OrderRepository;
import com.phonestore.util.PageUtil;
import com.phonestore.util.StringUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CouponService {

    private final CouponRepository couponRepository;
    private final OrderRepository orderRepository;

    // ===================== TINH TOAN (chi thuc hien o Backend) =====================

    /** Kiem tra ma con dung duoc cho don co tam tinh subtotal. Nem BadRequestException neu khong hop le. */
    public static void validate(Coupon c, BigDecimal subtotal, LocalDateTime now) {
        if (!c.isActive()) {
            throw new BadRequestException("Mã giảm giá đã ngừng hoạt động");
        }
        if (now.isBefore(c.getStartDate())) {
            throw new BadRequestException("Mã giảm giá chưa đến thời gian áp dụng");
        }
        if (now.isAfter(c.getEndDate())) {
            throw new BadRequestException("Mã giảm giá đã hết hạn");
        }
        if (c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit()) {
            throw new BadRequestException("Mã giảm giá đã hết lượt sử dụng");
        }
        if (subtotal.compareTo(c.getMinOrderValue()) < 0) {
            throw new BadRequestException("Đơn hàng cần tối thiểu " + formatVnd(c.getMinOrderValue())
                    + " để áp dụng mã này");
        }
    }

    /** So tien giam: PERCENT = subtotal * % (co tran toi da), FIXED = so tien co dinh; khong vuot qua subtotal. */
    public static BigDecimal calculateDiscount(Coupon c, BigDecimal subtotal) {
        BigDecimal discount;
        if (c.getDiscountType() == DiscountType.PERCENT) {
            discount = subtotal.multiply(c.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN);
            if (c.getMaxDiscountAmount() != null && discount.compareTo(c.getMaxDiscountAmount()) > 0) {
                discount = c.getMaxDiscountAmount();
            }
        } else {
            discount = c.getDiscountValue();
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        return discount.setScale(2, RoundingMode.DOWN);
    }

    static String formatVnd(BigDecimal amount) {
        return NumberFormat.getInstance(Locale.forLanguageTag("vi-VN")).format(amount.setScale(0, RoundingMode.DOWN)) + "đ";
    }

    // ===================== KHACH HANG =====================

    @Transactional(readOnly = true)
    public List<CouponResponse> listAvailable() {
        return couponRepository.findAvailable(LocalDateTime.now()).stream().map(CommonMapper::toCoupon).toList();
    }

    // ===================== ADMIN =====================

    @Transactional(readOnly = true)
    public PageResponse<CouponResponse> search(String keyword, Boolean active, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(couponRepository.search(StringUtil.blankToNull(keyword), active, pageable),
                CommonMapper::toCoupon);
    }

    @Transactional(readOnly = true)
    public CouponResponse get(Long id) {
        return CommonMapper.toCoupon(find(id));
    }

    @Transactional
    public CouponResponse create(CouponRequest req) {
        Coupon c = new Coupon();
        apply(c, req, 0L);
        return CommonMapper.toCoupon(couponRepository.save(c));
    }

    @Transactional
    public CouponResponse update(Long id, CouponRequest req) {
        Coupon c = couponRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá"));
        apply(c, req, id);
        return CommonMapper.toCoupon(c);
    }

    @Transactional
    public CouponResponse setActive(Long id, boolean active) {
        Coupon c = find(id);
        c.setActive(active);
        return CommonMapper.toCoupon(c);
    }

    @Transactional
    public void delete(Long id) {
        Coupon c = find(id);
        if (orderRepository.existsByCouponId(id)) {
            throw new ConflictException("Mã giảm giá đã được dùng trong đơn hàng, hãy ngừng hoạt động thay vì xóa");
        }
        couponRepository.delete(c);
    }

    private void apply(Coupon c, CouponRequest req, Long id) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        if (couponRepository.existsByCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("Mã giảm giá đã tồn tại");
        }
        if (req.discountType() == DiscountType.PERCENT && req.discountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new BadRequestException("Giảm theo phần trăm không được vượt quá 100%");
        }
        if (!req.endDate().isAfter(req.startDate())) {
            throw new BadRequestException("Ngày kết thúc phải sau ngày bắt đầu");
        }
        if (req.usageLimit() != null && req.usageLimit() < c.getUsedCount()) {
            throw new BadRequestException("Giới hạn lượt dùng không được nhỏ hơn số lượt đã dùng (" + c.getUsedCount() + ")");
        }
        c.setCode(code);
        c.setDescription(StringUtil.blankToNull(req.description()));
        c.setDiscountType(req.discountType());
        c.setDiscountValue(req.discountValue());
        c.setMaxDiscountAmount(req.discountType() == DiscountType.PERCENT ? req.maxDiscountAmount() : null);
        c.setMinOrderValue(req.minOrderValue());
        c.setUsageLimit(req.usageLimit());
        c.setStartDate(req.startDate());
        c.setEndDate(req.endDate());
        if (req.active() != null) c.setActive(req.active());
    }

    private Coupon find(Long id) {
        return couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá"));
    }
}
