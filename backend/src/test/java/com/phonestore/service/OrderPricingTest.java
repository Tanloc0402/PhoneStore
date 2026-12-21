package com.phonestore.service;

import com.phonestore.config.AppProperties;
import com.phonestore.entity.Coupon;
import com.phonestore.entity.enums.DiscountType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Kiem tra cong thuc tinh tien don hang: tong = tam tinh - giam gia + phi giao hang. */
class OrderPricingTest {

    private final AppProperties props = new AppProperties(
            new AppProperties.Jwt("", 30, 7),
            new AppProperties.Cookie(false),
            new AppProperties.Cors(List.of("http://localhost:5173")),
            new AppProperties.Upload("uploads"),
            new AppProperties.OrderConfig(new BigDecimal("30000"), new BigDecimal("2000000")),
            new AppProperties.Stock(5));

    private final OrderService service = new OrderService(null, null, null, null, null, null, props, null);

    @Test
    void chargesShippingBelowThreshold() {
        OrderService.PriceBreakdown p = service.calculate(new BigDecimal("1500000"), null);
        assertEquals(0, new BigDecimal("30000").compareTo(p.shippingFee()));
        assertEquals(0, new BigDecimal("1530000").compareTo(p.total()));
    }

    @Test
    void freeShippingFromThreshold() {
        OrderService.PriceBreakdown p = service.calculate(new BigDecimal("2000000"), null);
        assertEquals(0, BigDecimal.ZERO.compareTo(p.shippingFee()));
        assertEquals(0, new BigDecimal("2000000").compareTo(p.total()));
    }

    @Test
    void appliesCouponThenShipping() {
        Coupon c = new Coupon();
        c.setDiscountType(DiscountType.FIXED);
        c.setDiscountValue(new BigDecimal("300000"));
        c.setMinOrderValue(BigDecimal.ZERO);
        c.setStartDate(LocalDateTime.now().minusDays(1));
        c.setEndDate(LocalDateTime.now().plusDays(1));
        c.setActive(true);
        // 2.100.000 - 300.000 = 1.800.000 < 2.000.000 -> tinh phi ship
        OrderService.PriceBreakdown p = service.calculate(new BigDecimal("2100000"), c);
        assertEquals(0, new BigDecimal("300000").compareTo(p.discount()));
        assertEquals(0, new BigDecimal("30000").compareTo(p.shippingFee()));
        assertEquals(0, new BigDecimal("1830000").compareTo(p.total()));
    }
}
