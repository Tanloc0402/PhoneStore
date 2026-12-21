package com.phonestore.security;

import com.phonestore.config.AppProperties;
import com.phonestore.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

/**
 * Tao va kiem tra JWT access token (HMAC-SHA256).
 * Access token co thoi han ngan (mac dinh 30 phut) va duoc gui qua header Authorization: Bearer ...
 */
@Slf4j
@Service
public class JwtService {

    private final SecretKey key;
    private final long accessTokenMinutes;

    public JwtService(AppProperties props) {
        String secret = props.jwt().secret();
        byte[] keyBytes;
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            log.warn("JWT_SECRET chua duoc cau hinh (hoac ngan hon 32 ky tu). "
                    + "He thong sinh secret ngau nhien - moi token se mat hieu luc khi khoi dong lai. "
                    + "Hay dat JWT_SECRET trong file .env khi trien khai.");
            keyBytes = new byte[64];
            new SecureRandom().nextBytes(keyBytes);
        } else {
            keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        }
        this.key = Keys.hmacShaKeyFor(keyBytes);
        this.accessTokenMinutes = props.jwt().accessTokenMinutes();
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("role", user.getRole().getName().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(accessTokenMinutes, ChronoUnit.MINUTES)))
                .signWith(key)
                .compact();
    }

    /** Giai ma token. Nem ExpiredJwtException neu het han, JwtException neu khong hop le. */
    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public long getAccessTokenSeconds() {
        return accessTokenMinutes * 60;
    }
}
