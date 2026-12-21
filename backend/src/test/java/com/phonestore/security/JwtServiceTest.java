package com.phonestore.security;

import com.phonestore.config.AppProperties;
import com.phonestore.entity.Role;
import com.phonestore.entity.User;
import com.phonestore.entity.enums.RoleName;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static AppProperties props(long minutes) {
        return new AppProperties(
                new AppProperties.Jwt("unit-test-secret-key-at-least-32-bytes-long!!", minutes, 7),
                new AppProperties.Cookie(false), new AppProperties.Cors(List.of()), new AppProperties.Upload("uploads"),
                new AppProperties.OrderConfig(BigDecimal.ZERO, BigDecimal.ZERO), new AppProperties.Stock(5));
    }

    private static User user() {
        Role role = new Role();
        role.setName(RoleName.CUSTOMER);
        User u = new User();
        u.setId(42L);
        u.setEmail("a@example.com");
        u.setRole(role);
        return u;
    }

    @Test
    void tokenContainsSubjectAndRole() {
        JwtService jwt = new JwtService(props(30));
        Claims claims = jwt.parse(jwt.generateAccessToken(user()));
        assertEquals("42", claims.getSubject());
        assertEquals("CUSTOMER", claims.get("role"));
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService jwt = new JwtService(props(-1));
        String token = jwt.generateAccessToken(user());
        assertThrows(ExpiredJwtException.class, () -> jwt.parse(token));
    }

    @Test
    void tamperedTokenIsRejected() {
        JwtService jwt = new JwtService(props(30));
        String token = jwt.generateAccessToken(user());
        String tampered = token.substring(0, token.length() - 3) + (token.endsWith("aaa") ? "bbb" : "aaa");
        assertThrows(JwtException.class, () -> jwt.parse(tampered));
    }

    @Test
    void bcryptHashesOfDemoAccountsMatchDocumentedPasswords() {
        var encoder = new BCryptPasswordEncoder();
        assertTrue(encoder.matches("Admin@123", "$2a$10$tEuzom6RkfxsLaXl5xCDrOSn0c.CHp1D1MsJN9XUdj5ZaIUORkxYy"));
        assertTrue(encoder.matches("Customer@123", "$2a$10$ts3/r4lZhpb9PKQkZHScP.gLQb8m0XPwhEnqMVz4oLb.Mnm5yKnvW"));
    }
}
