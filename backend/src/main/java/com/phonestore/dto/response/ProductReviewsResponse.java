package com.phonestore.dto.response;

import java.util.Map;

public record ProductReviewsResponse(
        double averageRating,
        long reviewCount,
        Map<Integer, Long> distribution,
        PageResponse<ReviewResponse> reviews
) {
}
