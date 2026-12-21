package com.phonestore.repository;

import com.phonestore.entity.OrderItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    boolean existsByProductId(Long productId);

    /** Khach hang da mua san pham trong mot don hang da hoan tat hay chua (dieu kien danh gia). */
    @Query("""
            SELECT COUNT(oi) > 0 FROM OrderItem oi
            WHERE oi.product.id = :productId AND oi.order.user.id = :userId
              AND oi.order.orderStatus = com.phonestore.entity.enums.OrderStatus.COMPLETED
            """)
    boolean hasPurchasedCompleted(@Param("userId") Long userId, @Param("productId") Long productId);

    /** San pham ban chay: tong so luong trong cac don khong bi huy. */
    @Query("""
            SELECT oi.product.id, oi.productName, oi.thumbnailUrl, SUM(oi.quantity), SUM(oi.lineTotal)
            FROM OrderItem oi
            WHERE oi.product IS NOT NULL
              AND oi.order.orderStatus <> com.phonestore.entity.enums.OrderStatus.CANCELLED
            GROUP BY oi.product.id, oi.productName, oi.thumbnailUrl
            ORDER BY SUM(oi.quantity) DESC
            """)
    List<Object[]> findBestSellers(Pageable pageable);
}
