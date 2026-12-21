package com.phonestore.service;

import com.phonestore.config.AppProperties;
import com.phonestore.dto.request.ChangePasswordRequest;
import com.phonestore.dto.request.LoginRequest;
import com.phonestore.dto.request.RegisterRequest;
import com.phonestore.dto.response.AuthResponse;
import com.phonestore.entity.Cart;
import com.phonestore.entity.RefreshToken;
import com.phonestore.entity.Role;
import com.phonestore.entity.User;
import com.phonestore.entity.enums.RoleName;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ForbiddenException;
import com.phonestore.exception.UnauthorizedException;
import com.phonestore.mapper.UserMapper;
import com.phonestore.repository.CartRepository;
import com.phonestore.repository.RefreshTokenRepository;
import com.phonestore.repository.RoleRepository;
import com.phonestore.repository.UserRepository;
import com.phonestore.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

/**
 * Nghiep vu xac thuc:
 *  - Dang ky (luon la CUSTOMER), dang nhap, lam moi token, dang xuat, doi mat khau.
 *  - Access token (JWT, ngan han) tra trong body; refresh token (ngau nhien, dai han) dat trong HttpOnly cookie,
 *    DB chi luu ban bam SHA-256. Moi lan refresh se thu hoi token cu va cap token moi (rotation).
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CartRepository cartRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties props;

    /** Ket qua dang nhap: body tra ve client + refresh token goc de controller dat vao cookie. */
    public record AuthResult(AuthResponse response, String refreshToken) {
    }

    @Transactional
    public AuthResult register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email đã được sử dụng");
        }
        if (userRepository.existsByPhone(req.phone().trim())) {
            throw new ConflictException("Số điện thoại đã được sử dụng");
        }
        // Dang ky cong khai CHI tao tai khoan CUSTOMER, khong nhan role tu client
        Role customerRole = roleRepository.findByName(RoleName.CUSTOMER)
                .orElseThrow(() -> new IllegalStateException("Thiếu vai trò CUSTOMER trong database"));

        User user = new User();
        user.setRole(customerRole);
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(req.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setActive(true);
        userRepository.save(user);

        Cart cart = new Cart();
        cart.setUser(user);
        cartRepository.save(cart);

        return issueTokens(user);
    }

    @Transactional
    public AuthResult login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new UnauthorizedException("Email hoặc mật khẩu không đúng"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Email hoặc mật khẩu không đúng");
        }
        if (!user.isActive()) {
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên");
        }
        return issueTokens(user);
    }

    /** Doi refresh token (tu cookie) lay access token moi, dong thoi xoay vong refresh token. */
    @Transactional(noRollbackFor = com.phonestore.exception.ApiException.class)
    public AuthResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new UnauthorizedException("Không tìm thấy phiên đăng nhập");
        }
        RefreshToken stored = refreshTokenRepository.findByTokenHash(sha256(rawRefreshToken))
                .orElseThrow(() -> new UnauthorizedException("Phiên đăng nhập không hợp lệ"));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new UnauthorizedException("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
        }
        User user = stored.getUser();
        if (!user.isActive()) {
            stored.setRevoked(true);
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa");
        }
        stored.setRevoked(true);
        return issueTokens(user);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(sha256(rawRefreshToken))
                .ifPresent(t -> t.setRevoked(true));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Không tìm thấy tài khoản"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Mật khẩu hiện tại không đúng");
        }
        if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        // Dang xuat moi thiet bi khac
        refreshTokenRepository.revokeAllByUserId(userId);
    }

    private AuthResult issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);

        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String rawRefresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(sha256(rawRefresh));
        rt.setExpiresAt(LocalDateTime.now().plusDays(props.jwt().refreshTokenDays()));
        refreshTokenRepository.save(rt);

        AuthResponse body = new AuthResponse(accessToken, "Bearer", jwtService.getAccessTokenSeconds(),
                UserMapper.toResponse(user));
        return new AuthResult(body, rawRefresh);
    }

    static String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
