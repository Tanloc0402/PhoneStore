package com.phonestore.dto.response;

public record AddressResponse(
        Long id,
        String recipientName,
        String phone,
        String province,
        String district,
        String ward,
        String streetAddress,
        String fullAddress,
        boolean isDefault
) {
}
