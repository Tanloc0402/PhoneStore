package com.phonestore.repository;

import com.phonestore.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    @EntityGraph(attributePaths = {"brand", "category"})
    Optional<Product> findBySlug(String slug);

    @EntityGraph(attributePaths = {"brand", "category"})
    Optional<Product> findWithBrandAndCategoryById(Long id);

    boolean existsBySlugAndIdNot(String slug, Long id);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    long countByBrandId(Long brandId);

    long countByCategoryId(Long categoryId);

    long countByActiveTrue();

    /**
     * Khoa ghi (SELECT ... FOR UPDATE) cac san pham khi dat hang / hoan kho
     * de 2 giao dich dong thoi khong the cung tru mot luong ton kho.
     * Sap xep theo id de tranh deadlock.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id IN :ids ORDER BY p.id")
    List<Product> findAllByIdForUpdate(@Param("ids") Collection<Long> ids);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("""
            SELECT p FROM Product p
            WHERE p.active = true AND p.stockQuantity <= :threshold
            ORDER BY p.stockQuantity ASC, p.id ASC
            """)
    List<Product> findLowStock(@Param("threshold") int threshold, Pageable pageable);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("""
            SELECT p FROM Product p
            WHERE p.active = true AND p.brand.active = true AND p.category.active = true
              AND p.category.id = :categoryId AND p.id <> :excludeId
            ORDER BY p.featured DESC, p.createdAt DESC
            """)
    List<Product> findRelated(@Param("categoryId") Long categoryId, @Param("excludeId") Long excludeId, Pageable pageable);
}
