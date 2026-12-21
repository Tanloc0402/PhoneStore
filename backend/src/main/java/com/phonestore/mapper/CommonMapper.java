package com.phonestore.mapper;

import com.phonestore.dto.response.AddressResponse;
import com.phonestore.dto.response.CouponResponse;
import com.phonestore.dto.response.ReviewResponse;
import com.phonestore.entity.Address;
import com.phonestore.entity.Coupon;
import com.phonestore.entity.Review;

import java.time.LocalDateTime;

public final class CommonMapper {

    private CommonMapper() {
    }

    public static AddressResponse toAddress(Address a) {
        return new AddressResponse(a.getId(), a.getRecipientName(), a.getPhone(), a.getProvince(), a.getDistrict(),
                a.getWard(), a.getStreetAddress(), a.getFullAddress(), a.isDefaultAddress());
    }

    public static CouponResponse toCoupon(Coupon c) {
        return new CouponResponse(c.getId(), c.getCode(), c.getDescription(), c.getDiscountType().name(),
                c.getDiscountValue(), c.getMaxDiscountAmount(), c.getMinOrderValue(), c.getUsageLimit(),
                c.getUsedCount(), c.getStartDate(), c.getEndDate(), c.isActive(), couponState(c), c.getCreatedAt());
    }

    /** Trang thai hien thi: ACTIVE, INACTIVE, UPCOMING, EXPIRED, USED_UP. */
    public static String couponState(Coupon c) {
        LocalDateTime now = LocalDateTime.now();
        if (!c.isActive()) return "INACTIVE";
        if (now.isBefore(c.getStartDate())) return "UPCOMING";
        if (now.isAfter(c.getEndDate())) return "EXPIRED";
        if (c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit()) return "USED_UP";
        return "ACTIVE";
    }

    public static ReviewResponse toReview(Review r) {
        return new ReviewResponse(r.getId(), r.getProduct().getId(), r.getProduct().getName(), r.getProduct().getSlug(),
                r.getUser().getId(), r.getUser().getFullName(), r.getUser().getAvatarUrl(), r.getRating(),
                r.getComment(), r.isVisible(), r.getCreatedAt(), r.getUpdatedAt());
    }
}
