package com.phonestore.repository;

import com.phonestore.entity.Coupon;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CouponRepository extends JpaRepository<Coupon, Long> {

    Optional<Coupon> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Coupon c WHERE UPPER(c.code) = UPPER(:code)")
    Optional<Coupon> findByCodeForUpdate(@Param("code") String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Coupon c WHERE c.id = :id")
    Optional<Coupon> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT c FROM Coupon c
            WHERE c.active = true AND c.startDate <= :now AND c.endDate >= :now
              AND (c.usageLimit IS NULL OR c.usedCount < c.usageLimit)
            ORDER BY c.minOrderValue ASC
            """)
    List<Coupon> findAvailable(@Param("now") LocalDateTime now);

    @Query("""
            SELECT c FROM Coupon c
            WHERE (:active IS NULL OR c.active = :active)
              AND (:keyword IS NULL OR LOWER(c.code) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(c.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Coupon> search(@Param("keyword") String keyword, @Param("active") Boolean active, Pageable pageable);
}
