package com.phonestore.controller;

import com.phonestore.config.AppProperties;
import com.phonestore.dto.request.LoginRequest;
import com.phonestore.dto.request.RegisterRequest;
import com.phonestore.dto.response.AuthResponse;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

/**
 * Xac thuc: dang ky, dang nhap, lam moi token, dang xuat.
 * - Access token (JWT) tra trong body -> Frontend giu trong bo nho (khong luu localStorage).
 * - Refresh token dat trong cookie HttpOnly, SameSite=Strict, chi gui toi /api/auth.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    public static final String REFRESH_COOKIE = "ps_refresh";
    private static final String COOKIE_PATH = "/api/auth";

    private final AuthService authService;
    private final AppProperties props;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return withCookie(HttpStatus.CREATED, authService.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return withCookie(HttpStatus.OK, authService.login(req));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String token) {
        return withCookie(HttpStatus.OK, authService.refresh(token));
    }

    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String token) {
        authService.logout(token);
        ResponseCookie clear = baseCookie("").maxAge(0).build();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clear.toString())
                .body(new MessageResponse("Đã đăng xuất"));
    }

    private ResponseEntity<AuthResponse> withCookie(HttpStatus status, AuthService.AuthResult result) {
        ResponseCookie cookie = baseCookie(result.refreshToken())
                .maxAge(Duration.ofDays(props.jwt().refreshTokenDays()))
                .build();
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.response());
    }

    private ResponseCookie.ResponseCookieBuilder baseCookie(String value) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(props.cookie().secure())
                .sameSite("Strict")
                .path(COOKIE_PATH);
    }
}
