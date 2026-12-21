package com.phonestore.entity.enums;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Trang thai don hang va quy tac chuyen trang thai hop le.
 *
 * PENDING ---> CONFIRMED ---> SHIPPING ---> COMPLETED
 *    |             |
 *    +-------------+--------> CANCELLED
 *
 * COMPLETED va CANCELLED la trang thai ket thuc (khong chuyen tiep duoc nua).
 */
public enum OrderStatus {
    PENDING,
    CONFIRMED,
    SHIPPING,
    COMPLETED,
    CANCELLED;

    private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = Map.of(
            PENDING, EnumSet.of(CONFIRMED, CANCELLED),
            CONFIRMED, EnumSet.of(SHIPPING, CANCELLED),
            SHIPPING, EnumSet.of(COMPLETED),
            COMPLETED, EnumSet.noneOf(OrderStatus.class),
            CANCELLED, EnumSet.noneOf(OrderStatus.class)
    );

    public boolean canTransitionTo(OrderStatus target) {
        return TRANSITIONS.get(this).contains(target);
    }

    public Set<OrderStatus> nextStatuses() {
        return TRANSITIONS.get(this);
    }
}
