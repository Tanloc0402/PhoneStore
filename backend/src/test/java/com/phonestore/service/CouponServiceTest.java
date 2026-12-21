package com.phonestore.service;

import com.phonestore.entity.Coupon;
import com.phonestore.entity.enums.DiscountType;
import com.phonestore.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

/** Kiem tra cach tinh va dieu kien ap dung ma giam gia (thuc hien o Backend). */
class CouponServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 6, 1, 12, 0);

    private Coupon coupon(DiscountType type, String value, String max, String minOrder, Integer limit, int used) {
        Coupon c = new Coupon();
        c.setCode("TEST");
        c.setDiscountType(type);
        c.setDiscountValue(new BigDecimal(value));
        c.setMaxDiscountAmount(max == null ? null : new BigDecimal(max));
        c.setMinOrderValue(new BigDecimal(minOrder));
        c.setUsageLimit(limit);
        c.setUsedCount(used);
        c.setStartDate(NOW.minusDays(1));
        c.setEndDate(NOW.plusDays(1));
        c.setActive(true);
        return c;
    }

    @Test
    void percentDiscountIsCappedByMaxAmount() {
        Coupon c = coupon(DiscountType.PERCENT, "10", "500000", "0", null, 0);
        assertEquals(0, new BigDecimal("200000").compareTo(CouponService.calculateDiscount(c, new BigDecimal("2000000"))));
        assertEquals(0, new BigDecimal("500000").compareTo(CouponService.calculateDiscount(c, new BigDecimal("13500000"))));
    }

    @Test
    void fixedDiscountNeverExceedsSubtotal() {
        Coupon c = coupon(DiscountType.FIXED, "1000000", null, "0", null, 0);
        assertEquals(0, new BigDecimal("300000").compareTo(CouponService.calculateDiscount(c, new BigDecimal("300000"))));
        assertEquals(0, new BigDecimal("1000000").compareTo(CouponService.calculateDiscount(c, new BigDecimal("5000000"))));
    }

    @Test
    void rejectsWhenBelowMinimumOrder() {
        Coupon c = coupon(DiscountType.FIXED, "300000", null, "5000000", null, 0);
        assertThrows(BadRequestException.class, () -> CouponService.validate(c, new BigDecimal("4999999"), NOW));
        assertDoesNotThrow(() -> CouponService.validate(c, new BigDecimal("5000000"), NOW));
    }

    @Test
    void rejectsExpiredInactiveOrUsedUp() {
        Coupon expired = coupon(DiscountType.FIXED, "1000", null, "0", null, 0);
        expired.setEndDate(NOW.minusHours(1));
        assertThrows(BadRequestException.class, () -> CouponService.validate(expired, BigDecimal.TEN, NOW));

        Coupon upcoming = coupon(DiscountType.FIXED, "1000", null, "0", null, 0);
        upcoming.setStartDate(NOW.plusHours(1));
        assertThrows(BadRequestException.class, () -> CouponService.validate(upcoming, BigDecimal.TEN, NOW));

        Coupon inactive = coupon(DiscountType.FIXED, "1000", null, "0", null, 0);
        inactive.setActive(false);
        assertThrows(BadRequestException.class, () -> CouponService.validate(inactive, BigDecimal.TEN, NOW));

        Coupon usedUp = coupon(DiscountType.FIXED, "1000", null, "0", 5, 5);
        assertThrows(BadRequestException.class, () -> CouponService.validate(usedUp, BigDecimal.TEN, NOW));
    }
}
