package com.phonestore.service;

import com.phonestore.dto.request.ReviewRequest;
import com.phonestore.dto.response.*;
import com.phonestore.entity.Product;
import com.phonestore.entity.Review;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ForbiddenException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CommonMapper;
import com.phonestore.repository.OrderItemRepository;
import com.phonestore.repository.ProductRepository;
import com.phonestore.repository.ReviewRepository;
import com.phonestore.repository.UserRepository;
import com.phonestore.util.PageUtil;
import com.phonestore.util.StringUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

/** Danh gia san pham: chi khach hang da mua (don COMPLETED) moi duoc danh gia, moi nguoi 1 danh gia / san pham. */
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public ProductReviewsResponse productReviews(Long productId, int page, int size) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm");
        }
        Object[] summary = reviewRepository.ratingSummary(productId).get(0);
        double avg = Math.round(((Number) summary[0]).doubleValue() * 10) / 10.0;
        long count = ((Number) summary[1]).longValue();
        Map<Integer, Long> dist = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) dist.put(star, 0L);
        for (Object[] row : reviewRepository.ratingDistribution(productId)) {
            dist.put(((Number) row[0]).intValue(), ((Number) row[1]).longValue());
        }
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        var reviews = PageResponse.of(reviewRepository.findByProductIdAndVisibleTrue(productId, pageable),
                CommonMapper::toReview);
        return new ProductReviewsResponse(avg, count, dist, reviews);
    }

    @Transactional(readOnly = true)
    public ReviewEligibilityResponse eligibility(Long userId, Long productId) {
        boolean purchased = orderItemRepository.hasPurchasedCompleted(userId, productId);
        var existing = reviewRepository.findByProductIdAndUserId(productId, userId).map(CommonMapper::toReview);
        String message;
        if (existing.isPresent()) {
            message = "Bạn đã đánh giá sản phẩm này, bạn có thể chỉnh sửa đánh giá";
        } else if (purchased) {
            message = "Bạn có thể đánh giá sản phẩm này";
        } else {
            message = "Chỉ khách hàng đã mua và nhận hàng thành công mới có thể đánh giá";
        }
        return new ReviewEligibilityResponse(purchased, purchased && existing.isEmpty(), existing.orElse(null), message);
    }

    @Transactional
    public ReviewResponse create(Long userId, ReviewRequest req) {
        if (req.productId() == null) {
            throw new BadRequestException("Thiếu mã sản phẩm");
        }
        Product product = productRepository.findById(req.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        if (!orderItemRepository.hasPurchasedCompleted(userId, product.getId())) {
            throw new ForbiddenException("Bạn chỉ có thể đánh giá sản phẩm đã mua và nhận hàng thành công");
        }
        if (reviewRepository.findByProductIdAndUserId(product.getId(), userId).isPresent()) {
            throw new ConflictException("Bạn đã đánh giá sản phẩm này, hãy chỉnh sửa đánh giá cũ");
        }
        Review r = new Review();
        r.setProduct(product);
        r.setUser(userRepository.getReferenceById(userId));
        r.setRating(req.rating());
        r.setComment(StringUtil.blankToNull(req.comment()));
        r.setVisible(true);
        reviewRepository.saveAndFlush(r);
        return CommonMapper.toReview(reviewRepository.findById(r.getId()).orElseThrow());
    }

    @Transactional
    public ReviewResponse update(Long userId, Long reviewId, ReviewRequest req) {
        Review r = reviewRepository.findByIdAndUserId(reviewId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá"));
        r.setRating(req.rating());
        r.setComment(StringUtil.blankToNull(req.comment()));
        return CommonMapper.toReview(r);
    }

    // ===================== ADMIN =====================

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> search(String keyword, Boolean visible, Integer rating, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.of(reviewRepository.search(StringUtil.blankToNull(keyword), visible, rating, pageable),
                CommonMapper::toReview);
    }

    @Transactional
    public ReviewResponse setVisible(Long id, boolean visible) {
        Review r = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá"));
        r.setVisible(visible);
        return CommonMapper.toReview(r);
    }
}
