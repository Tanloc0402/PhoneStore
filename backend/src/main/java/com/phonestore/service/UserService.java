package com.phonestore.service;

import com.phonestore.dto.request.UpdateProfileRequest;
import com.phonestore.dto.response.AdminUserDetailResponse;
import com.phonestore.dto.response.OrderResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.dto.response.UserResponse;
import com.phonestore.entity.User;
import com.phonestore.entity.enums.RoleName;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.OrderMapper;
import com.phonestore.mapper.UserMapper;
import com.phonestore.repository.AddressRepository;
import com.phonestore.repository.OrderRepository;
import com.phonestore.repository.RefreshTokenRepository;
import com.phonestore.repository.UserRepository;
import com.phonestore.util.PageUtil;
import com.phonestore.util.StringUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    @Transactional(readOnly = true)
    public UserResponse getMe(Long userId) {
        return UserMapper.toResponse(findUser(userId));
    }

    @Transactional
    public UserResponse updateMe(Long userId, UpdateProfileRequest req) {
        User user = findUser(userId);
        String phone = req.phone().trim();
        if (userRepository.existsByPhoneAndIdNot(phone, userId)) {
            throw new ConflictException("Số điện thoại đã được sử dụng bởi tài khoản khác");
        }
        // Chi cap nhat thong tin ca nhan; email va role KHONG duoc sua qua API nay
        user.setFullName(req.fullName().trim());
        user.setPhone(phone);
        user.setAvatarUrl(StringUtil.blankToNull(req.avatarUrl()));
        return UserMapper.toResponse(user);
    }

    // ===================== ADMIN =====================

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> search(String keyword, RoleName role, Boolean active, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.of(userRepository.search(StringUtil.blankToNull(keyword), role, active, pageable),
                UserMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public AdminUserDetailResponse getDetail(Long id) {
        User user = findUser(id);
        return new AdminUserDetailResponse(UserMapper.toResponse(user),
                orderRepository.countByUserId(id),
                orderRepository.sumSpentByUser(id),
                addressRepository.countByUserId(id));
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getUserOrders(Long id, int page, int size) {
        findUser(id);
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "placedAt"));
        return PageResponse.of(orderRepository.findByUser(id, null, pageable), o -> OrderMapper.toListItem(o, false));
    }

    /** Khoa / mo khoa tai khoan. Khong cho khoa chinh minh va khong cho khoa tai khoan ADMIN. */
    @Transactional
    public UserResponse setActive(Long currentAdminId, Long targetId, boolean active) {
        User user = findUser(targetId);
        if (!active) {
            if (user.getId().equals(currentAdminId)) {
                throw new BadRequestException("Bạn không thể tự khóa tài khoản đang sử dụng");
            }
            if (user.getRole().getName() == RoleName.ADMIN) {
                throw new BadRequestException("Không thể khóa tài khoản quản trị viên");
            }
            refreshTokenRepository.revokeAllByUserId(targetId);
        }
        user.setActive(active);
        return UserMapper.toResponse(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
    }
}
