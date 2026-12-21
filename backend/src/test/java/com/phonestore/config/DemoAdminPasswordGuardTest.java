package com.phonestore.config;

import com.phonestore.entity.User;
import com.phonestore.repository.RefreshTokenRepository;
import com.phonestore.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DemoAdminPasswordGuardTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private UserRepository users;
    private RefreshTokenRepository tokens;
    private User admin;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        tokens = mock(RefreshTokenRepository.class);
        admin = new User();
        admin.setId(1L);
        admin.setEmail("admin@phonestore.vn");
        admin.setPasswordHash(encoder.encode("Admin@123"));
        when(users.findByEmailIgnoreCase("admin@phonestore.vn")).thenReturn(Optional.of(admin));
    }

    private DemoAdminPasswordGuard guard(String newPassword, boolean requireChange) {
        return new DemoAdminPasswordGuard(users, tokens, encoder, newPassword, requireChange);
    }

    @Test
    void replacesDemoPasswordAndRevokesTokens() {
        guard("Mat-khau-online-2026", true).run(null);
        assertTrue(encoder.matches("Mat-khau-online-2026", admin.getPasswordHash()));
        assertFalse(encoder.matches("Admin@123", admin.getPasswordHash()));
        verify(users).save(admin);
        verify(tokens).revokeAllByUserId(1L);
    }

    @Test
    void doesNotOverwritePasswordAlreadyChangedByAdmin() {
        admin.setPasswordHash(encoder.encode("Admin-tu-doi-roi-99"));
        guard("Mat-khau-online-2026", true).run(null);
        assertTrue(encoder.matches("Admin-tu-doi-roi-99", admin.getPasswordHash()));
        verify(users, never()).save(any());
    }

    @Test
    void refusesToStartPublicWithDemoPassword() {
        assertThrows(IllegalStateException.class, () -> guard("", true).run(null));
        verify(users, never()).save(any());
    }

    @Test
    void localProfileOnlyWarns() {
        assertDoesNotThrow(() -> guard("", false).run(null));
        assertTrue(encoder.matches("Admin@123", admin.getPasswordHash()));
    }

    @Test
    void rejectsWeakOrDemoPassword() {
        assertThrows(IllegalStateException.class, () -> guard("ngan", true).run(null));
        assertThrows(IllegalStateException.class, () -> guard("Admin@123", true).run(null));
        assertTrue(encoder.matches("Admin@123", admin.getPasswordHash()));
    }
}
