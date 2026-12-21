package com.phonestore.controller;

import com.phonestore.dto.request.ChangePasswordRequest;
import com.phonestore.dto.request.UpdateProfileRequest;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.dto.response.UserResponse;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.AuthService;
import com.phonestore.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Thong tin tai khoan dang dang nhap (ca ADMIN va CUSTOMER). */
@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final AuthService authService;

    @GetMapping
    public UserResponse me(@AuthenticationPrincipal CustomUserDetails me) {
        return userService.getMe(me.getId());
    }

    @PutMapping
    public UserResponse update(@AuthenticationPrincipal CustomUserDetails me,
                               @Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateMe(me.getId(), req);
    }

    @PutMapping("/password")
    public MessageResponse changePassword(@AuthenticationPrincipal CustomUserDetails me,
                                          @Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(me.getId(), req);
        return new MessageResponse("Đổi mật khẩu thành công");
    }
}
