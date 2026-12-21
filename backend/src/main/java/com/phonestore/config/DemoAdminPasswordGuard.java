package com.phonestore.config;

import com.phonestore.repository.RefreshTokenRepository;
import com.phonestore.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Bao ve tai khoan admin demo khi chay cong khai.
 *
 * Migration V4 tao admin@phonestore.vn voi mat khau demo cong khai trong tai lieu (Admin@123).
 * - Neu co bien ADMIN_PASSWORD (app.admin.password) va admin VAN dang dung mat khau demo:
 *   doi sang mat khau moi (BCrypt) va thu hoi moi refresh token cua admin.
 *   Neu admin da tu doi mat khau khac thi KHONG ghi de.
 * - Neu app.admin.require-change=true (profile prod) ma admin van dung mat khau demo:
 *   dung khoi dong, de website cong khai khong bao gio chay voi mat khau admin cong khai.
 * Khong bao gio ghi mat khau ra log.
 */
@Component
public class DemoAdminPasswordGuard implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoAdminPasswordGuard.class);
    static final String DEMO_ADMIN_EMAIL = "admin@phonestore.vn";
    static final String DEMO_ADMIN_PASSWORD = "Admin@123";
    static final int MIN_LENGTH = 12;

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final String newPassword;
    private final boolean requireChange;

    public DemoAdminPasswordGuard(UserRepository userRepository,
                                  RefreshTokenRepository refreshTokenRepository,
                                  PasswordEncoder passwordEncoder,
                                  @Value("${app.admin.password:}") String newPassword,
                                  @Value("${app.admin.require-change:false}") boolean requireChange) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.newPassword = newPassword == null ? "" : newPassword;
        this.requireChange = requireChange;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        userRepository.findByEmailIgnoreCase(DEMO_ADMIN_EMAIL).ifPresent(admin -> {
            boolean usesDemoPassword = passwordEncoder.matches(DEMO_ADMIN_PASSWORD, admin.getPasswordHash());
            if (!usesDemoPassword) {
                return;
            }
            if (!newPassword.isBlank()) {
                validate(newPassword);
                admin.setPasswordHash(passwordEncoder.encode(newPassword));
                userRepository.save(admin);
                refreshTokenRepository.revokeAllByUserId(admin.getId());
                log.info("Da thay mat khau demo cua tai khoan admin bang gia tri ADMIN_PASSWORD (khong ghi ra log).");
            } else if (requireChange) {
                throw new IllegalStateException("Tai khoan " + DEMO_ADMIN_EMAIL
                        + " dang dung mat khau demo cong khai. Hay dat bien moi truong ADMIN_PASSWORD (toi thieu "
                        + MIN_LENGTH + " ky tu) truoc khi chay o moi truong cong khai.");
            } else {
                log.warn("Tai khoan admin demo dang dung mat khau demo cong khai - chi chap nhan khi chay local.");
            }
        });
    }

    static void validate(String password) {
        if (password.length() < MIN_LENGTH || password.length() > 64 || password.equals(DEMO_ADMIN_PASSWORD)) {
            throw new IllegalStateException("ADMIN_PASSWORD khong hop le: can tu " + MIN_LENGTH
                    + " den 64 ky tu va khac mat khau demo.");
        }
    }
}
