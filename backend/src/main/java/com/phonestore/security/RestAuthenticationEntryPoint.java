package com.phonestore.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.phonestore.dto.response.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

/** Tra ve 401 dang JSON khi chua dang nhap / token het han / token sai / tai khoan bi khoa. */
@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException authException) throws IOException {
        Object code = request.getAttribute(JwtAuthenticationFilter.AUTH_ERROR_ATTR);
        String codeStr = code != null ? code.toString() : "UNAUTHORIZED";
        String message = switch (codeStr) {
            case "TOKEN_EXPIRED" -> "Phiên đăng nhập đã hết hạn";
            case "TOKEN_INVALID" -> "Token không hợp lệ";
            case "ACCOUNT_LOCKED" -> "Tài khoản của bạn đã bị khóa";
            default -> "Bạn cần đăng nhập để tiếp tục";
        };
        ErrorResponse body = new ErrorResponse(LocalDateTime.now(), 401, "Unauthorized", codeStr, message,
                request.getRequestURI(), null);
        response.setStatus(401);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
