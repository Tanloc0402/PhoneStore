package com.phonestore.controller.admin;

import com.phonestore.dto.request.CategoryRequest;
import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.CategoryResponse;
import com.phonestore.dto.response.MessageResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.service.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/categories")
@RequiredArgsConstructor
public class AdminCategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public PageResponse<CategoryResponse> search(@RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) Boolean active,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return categoryService.search(keyword, active, page, size);
    }

    @GetMapping("/{id}")
    public CategoryResponse get(@PathVariable Long id) {
        return categoryService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@Valid @RequestBody CategoryRequest req) {
        return categoryService.create(req);
    }

    @PutMapping("/{id}")
    public CategoryResponse update(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
        return categoryService.update(id, req);
    }

    @PatchMapping("/{id}/active")
    public CategoryResponse setActive(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return categoryService.setActive(id, req.value());
    }

    @DeleteMapping("/{id}")
    public MessageResponse delete(@PathVariable Long id) {
        categoryService.delete(id);
        return new MessageResponse("Đã xóa danh mục");
    }
}
