package com.phonestore.service;

import com.phonestore.dto.request.AddressRequest;
import com.phonestore.dto.response.AddressResponse;
import com.phonestore.entity.Address;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CommonMapper;
import com.phonestore.repository.AddressRepository;
import com.phonestore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    public static final int MAX_ADDRESSES = 10;

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<AddressResponse> list(Long userId) {
        return addressRepository.findByUserIdOrderByDefaultAddressDescIdDesc(userId).stream()
                .map(CommonMapper::toAddress).toList();
    }

    @Transactional
    public AddressResponse create(Long userId, AddressRequest req) {
        long count = addressRepository.countByUserId(userId);
        if (count >= MAX_ADDRESSES) {
            throw new BadRequestException("Bạn chỉ được lưu tối đa " + MAX_ADDRESSES + " địa chỉ");
        }
        Address a = new Address();
        a.setUser(userRepository.getReferenceById(userId));
        apply(a, req);
        // Dia chi dau tien luon la mac dinh
        boolean makeDefault = count == 0 || Boolean.TRUE.equals(req.isDefault());
        a.setDefaultAddress(makeDefault);
        addressRepository.saveAndFlush(a);
        if (makeDefault) {
            addressRepository.clearDefaultExcept(userId, a.getId());
        }
        return CommonMapper.toAddress(a);
    }

    @Transactional
    public AddressResponse update(Long userId, Long id, AddressRequest req) {
        Address a = findOwned(userId, id);
        apply(a, req);
        if (Boolean.TRUE.equals(req.isDefault()) && !a.isDefaultAddress()) {
            a.setDefaultAddress(true);
            addressRepository.flush();
            addressRepository.clearDefaultExcept(userId, id);
        }
        return CommonMapper.toAddress(a);
    }

    @Transactional
    public AddressResponse setDefault(Long userId, Long id) {
        Address a = findOwned(userId, id);
        a.setDefaultAddress(true);
        addressRepository.flush();
        addressRepository.clearDefaultExcept(userId, id);
        return CommonMapper.toAddress(a);
    }

    /** Xoa dia chi. Don hang cu van giu snapshot dia chi nen khong bi anh huong. */
    @Transactional
    public void delete(Long userId, Long id) {
        Address a = findOwned(userId, id);
        boolean wasDefault = a.isDefaultAddress();
        addressRepository.delete(a);
        addressRepository.flush();
        if (wasDefault) {
            addressRepository.findByUserIdOrderByDefaultAddressDescIdDesc(userId).stream().findFirst()
                    .ifPresent(next -> next.setDefaultAddress(true));
        }
    }

    Address findOwned(Long userId, Long id) {
        return addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ"));
    }

    private void apply(Address a, AddressRequest req) {
        a.setRecipientName(req.recipientName().trim());
        a.setPhone(req.phone().trim());
        a.setProvince(req.province().trim());
        a.setDistrict(req.district().trim());
        a.setWard(req.ward().trim());
        a.setStreetAddress(req.streetAddress().trim());
    }
}
