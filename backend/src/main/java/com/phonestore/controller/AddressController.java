package com.phonestore.controller;

import com.phonestore.dto.request.AddressRequest;
import com.phonestore.dto.response.AddressResponse;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.AddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** So dia chi giao hang cua khach hang. */
@RestController
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;

    @GetMapping
    public List<AddressResponse> list(@AuthenticationPrincipal CustomUserDetails me) {
        return addressService.list(me.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AddressResponse create(@AuthenticationPrincipal CustomUserDetails me, @Valid @RequestBody AddressRequest req) {
        return addressService.create(me.getId(), req);
    }

    @PutMapping("/{id}")
    public AddressResponse update(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                  @Valid @RequestBody AddressRequest req) {
        return addressService.update(me.getId(), id, req);
    }

    @PatchMapping("/{id}/default")
    public AddressResponse setDefault(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id) {
        return addressService.setDefault(me.getId(), id);
    }

    @DeleteMapping("/{id}")
    public MessageResponse delete(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id) {
        addressService.delete(me.getId(), id);
        return new MessageResponse("Đã xóa địa chỉ");
    }
}
