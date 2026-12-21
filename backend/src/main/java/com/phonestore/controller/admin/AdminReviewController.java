package com.phonestore.controller.admin;

import com.phonestore.dto.request.ToggleRequest;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.dto.response.ReviewResponse;
import com.phonestore.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/reviews")
@RequiredArgsConstructor
public class AdminReviewController {

    private final ReviewService reviewService;

    @GetMapping
    public PageResponse<ReviewResponse> search(@RequestParam(required = false) String keyword,
                                               @RequestParam(required = false) Boolean visible,
                                               @RequestParam(required = false) Integer rating,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size) {
        return reviewService.search(keyword, visible, rating, page, size);
    }

    /** An / hien danh gia. */
    @PatchMapping("/{id}/visible")
    public ReviewResponse setVisible(@PathVariable Long id, @Valid @RequestBody ToggleRequest req) {
        return reviewService.setVisible(id, req.value());
    }
}
