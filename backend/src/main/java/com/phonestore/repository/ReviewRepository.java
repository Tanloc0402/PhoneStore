package com.phonestore.repository;

import com.phonestore.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    @EntityGraph(attributePaths = {"user"})
    Page<Review> findByProductIdAndVisibleTrue(Long productId, Pageable pageable);

    Optional<Review> findByProductIdAndUserId(Long productId, Long userId);

    Optional<Review> findByIdAndUserId(Long id, Long userId);

    @Query("SELECT COALESCE(AVG(r.rating), 0), COUNT(r) FROM Review r WHERE r.product.id = :productId AND r.visible = true")
    List<Object[]> ratingSummary(@Param("productId") Long productId);

    @Query("SELECT r.rating, COUNT(r) FROM Review r WHERE r.product.id = :productId AND r.visible = true GROUP BY r.rating")
    List<Object[]> ratingDistribution(@Param("productId") Long productId);

    @EntityGraph(attributePaths = {"user", "product"})
    @Query("""
            SELECT r FROM Review r
            WHERE (:visible IS NULL OR r.visible = :visible)
              AND (:rating IS NULL OR r.rating = :rating)
              AND (:keyword IS NULL
                   OR LOWER(r.product.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.user.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.comment) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Review> search(@Param("keyword") String keyword,
                        @Param("visible") Boolean visible,
                        @Param("rating") Integer rating,
                        Pageable pageable);
}
