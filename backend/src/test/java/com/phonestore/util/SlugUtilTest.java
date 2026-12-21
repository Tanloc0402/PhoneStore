package com.phonestore.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SlugUtilTest {

    @Test
    void convertsVietnameseToSlug() {
        assertEquals("dien-thoai-cao-cap", SlugUtil.toSlug("Điện thoại cao cấp"));
        assertEquals("iphone-15-pro-max-256gb", SlugUtil.toSlug("  iPhone 15 Pro Max 256GB  "));
        assertEquals("samsung-galaxy-s24", SlugUtil.toSlug("Samsung Galaxy S24!!"));
    }

    @Test
    void orderCodeHasExpectedFormat() {
        String code = OrderCodeGenerator.generate();
        assertEquals(true, code.matches("^[A-Z0-9-]{8,30}$"), code);
    }
}
