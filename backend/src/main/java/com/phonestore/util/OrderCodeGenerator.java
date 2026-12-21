package com.phonestore.util;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/** Sinh ma don hang dang PS241231-AB12CD (ngay dat + 6 ky tu ngau nhien). */
public final class OrderCodeGenerator {

    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyMMdd");

    private OrderCodeGenerator() {
    }

    public static String generate() {
        StringBuilder sb = new StringBuilder("PS").append(LocalDateTime.now().format(DATE)).append('-');
        for (int i = 0; i < 6; i++) {
            sb.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        }
        return sb.toString();
    }
}
