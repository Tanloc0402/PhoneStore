package com.phonestore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.List;

/** Cau hinh ung dung doc tu application.properties (tien to "app"). */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cookie cookie, Cors cors, Upload upload, OrderConfig order, Stock stock) {

    public record Jwt(String secret, long accessTokenMinutes, long refreshTokenDays) {
    }

    public record Cookie(boolean secure) {
    }

    public record Cors(List<String> allowedOrigins) {
    }

    public record Upload(String dir) {
    }

    public record OrderConfig(BigDecimal shippingFee, BigDecimal freeShippingThreshold) {
    }

    public record Stock(int lowThreshold) {
    }
}
