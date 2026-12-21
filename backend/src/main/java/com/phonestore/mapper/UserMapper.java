package com.phonestore.mapper;

import com.phonestore.dto.response.UserResponse;
import com.phonestore.entity.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User u) {
        return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl(),
                u.getRole().getName().name(), u.isActive(), u.getCreatedAt());
    }
}
