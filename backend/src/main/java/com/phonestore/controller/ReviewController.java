package com.phonestore.controller;

import com.phonestore.dto.request.ReviewRequest;
import com.phonestore.dto.response.ReviewEligibilityResponse;
import com.phonestore.dto.response.ReviewResponse;
import com.phonestore.security.CustomUserDetails;
import com.phonestore.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Khach hang danh gia san pham da mua. Danh sach danh gia cong khai: GET /api/products/{id}/reviews */
@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/eligibility")
    public ReviewEligibilityResponse eligibility(@AuthenticationPrincipal CustomUserDetails me,
                                                 @RequestParam Long productId) {
        return reviewService.eligibility(me.getId(), productId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(@AuthenticationPrincipal CustomUserDetails me, @Valid @RequestBody ReviewRequest req) {
        return reviewService.create(me.getId(), req);
    }

    @PutMapping("/{id}")
    public ReviewResponse update(@AuthenticationPrincipal CustomUserDetails me, @PathVariable Long id,
                                 @Valid @RequestBody ReviewRequest req) {
        return reviewService.update(me.getId(), id, req);
    }
}
