package com.phonestore.entity;

import com.phonestore.entity.enums.OrderStatus;
import org.junit.jupiter.api.Test;

import static com.phonestore.entity.enums.OrderStatus.*;
import static org.junit.jupiter.api.Assertions.*;

/** Kiem tra quy tac chuyen trang thai don hang. */
class OrderStatusTest {

    @Test
    void validForwardTransitions() {
        assertTrue(PENDING.canTransitionTo(CONFIRMED));
        assertTrue(CONFIRMED.canTransitionTo(SHIPPING));
        assertTrue(SHIPPING.canTransitionTo(COMPLETED));
    }

    @Test
    void cancelOnlyBeforeShipping() {
        assertTrue(PENDING.canTransitionTo(CANCELLED));
        assertTrue(CONFIRMED.canTransitionTo(CANCELLED));
        assertFalse(SHIPPING.canTransitionTo(CANCELLED));
        assertFalse(COMPLETED.canTransitionTo(CANCELLED));
    }

    @Test
    void cannotSkipOrGoBack() {
        assertFalse(PENDING.canTransitionTo(SHIPPING));
        assertFalse(PENDING.canTransitionTo(COMPLETED));
        assertFalse(SHIPPING.canTransitionTo(PENDING));
        assertFalse(COMPLETED.canTransitionTo(PENDING));
    }

    @Test
    void terminalStatesHaveNoNextStatus() {
        assertTrue(COMPLETED.nextStatuses().isEmpty());
        assertTrue(CANCELLED.nextStatuses().isEmpty());
        // CANCELLED la trang thai ket thuc -> kho chi duoc hoan 1 lan
        for (OrderStatus s : OrderStatus.values()) {
            assertFalse(CANCELLED.canTransitionTo(s));
        }
    }
}
