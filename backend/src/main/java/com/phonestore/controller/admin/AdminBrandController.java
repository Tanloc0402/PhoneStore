package com.phonestore.controller.admin;

import com.phonestore.dto.request.BrandRequest;
import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.BrandResponse;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.service.BrandService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/brands")
@RequiredArgsConstructor
public class AdminBrandController {

    private final BrandService brandService;

    @GetMapping
    public PageResponse<BrandResponse> search(@RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) Boolean active,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return brandService.search(keyword, active, page, size);
    }

    @GetMapping("/{id}")
    public BrandResponse get(@PathVariable Long id) {
        return brandService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BrandResponse create(@Valid @RequestBody BrandRequest req) {
        return brandService.create(req);
    }

    @PutMapping("/{id}")
    public BrandResponse update(@PathVariable Long id, @Valid @RequestBody BrandRequest req) {
        return brandService.update(id, req);
    }

    @PatchMapping("/{id}/active")
    public BrandResponse setActive(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return brandService.setActive(id, req.value());
    }

    @DeleteMapping("/{id}")
    public MessageResponse delete(@PathVariable Long id) {
        brandService.delete(id);
        return new MessageResponse("Đã xóa thương hiệu");
    }
}
