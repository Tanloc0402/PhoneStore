package com.phonestore.dto.response;

public record ReviewEligibilityResponse(
        boolean purchased,
        boolean canReview,
        ReviewResponse myReview,
        String message
) {
}
