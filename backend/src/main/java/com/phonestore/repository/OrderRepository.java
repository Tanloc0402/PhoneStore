package com.phonestore.repository;

import com.phonestore.entity.Order;
import com.phonestore.entity.enums.OrderStatus;
import com.phonestore.entity.enums.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    boolean existsByOrderCode(String orderCode);

    Optional<Order> findByIdAndUserId(Long id, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT o FROM Order o
            WHERE o.user.id = :userId AND (:status IS NULL OR o.orderStatus = :status)
            """)
    Page<Order> findByUser(@Param("userId") Long userId, @Param("status") OrderStatus status, Pageable pageable);

    @Query("""
            SELECT o FROM Order o
            WHERE (:status IS NULL OR o.orderStatus = :status)
              AND (:paymentStatus IS NULL OR o.paymentStatus = :paymentStatus)
              AND (:keyword IS NULL
                   OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(o.recipientName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR o.recipientPhone LIKE CONCAT('%', :keyword, '%')
                   OR LOWER(o.user.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Order> search(@Param("keyword") String keyword,
                       @Param("status") OrderStatus status,
                       @Param("paymentStatus") PaymentStatus paymentStatus,
                       Pageable pageable);

    boolean existsByCouponId(Long couponId);

    long countByOrderStatus(OrderStatus status);

    long countByUserId(Long userId);

    @Query("SELECT o.orderStatus, COUNT(o) FROM Order o GROUP BY o.orderStatus")
    List<Object[]> countGroupByStatus();

    /** Doanh thu: chi tinh don COMPLETED va da thanh toan (PAID). */
    @Query("""
            SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o
            WHERE o.orderStatus = com.phonestore.entity.enums.OrderStatus.COMPLETED
              AND o.paymentStatus = com.phonestore.entity.enums.PaymentStatus.PAID
            """)
    BigDecimal sumRevenue();

    @Query("""
            SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o
            WHERE o.user.id = :userId
              AND o.orderStatus = com.phonestore.entity.enums.OrderStatus.COMPLETED
              AND o.paymentStatus = com.phonestore.entity.enums.PaymentStatus.PAID
            """)
    BigDecimal sumSpentByUser(@Param("userId") Long userId);

    /** Doanh thu theo thang trong mot nam (theo ngay hoan tat don). */
    @Query(value = """
            SELECT MONTH(completed_at) AS m, COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS cnt
            FROM orders
            WHERE order_status = 'COMPLETED' AND payment_status = 'PAID' AND YEAR(completed_at) = :year
            GROUP BY MONTH(completed_at)
            ORDER BY m
            """, nativeQuery = true)
    List<Object[]> revenueByMonth(@Param("year") int year);

    @Query(value = """
            SELECT b.name, COALESCE(SUM(oi.line_total), 0) AS revenue, COALESCE(SUM(oi.quantity), 0) AS qty
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            JOIN products p ON p.id = oi.product_id
            JOIN brands b ON b.id = p.brand_id
            WHERE o.order_status = 'COMPLETED' AND o.payment_status = 'PAID' AND YEAR(o.completed_at) = :year
            GROUP BY b.id, b.name
            ORDER BY revenue DESC
            """, nativeQuery = true)
    List<Object[]> revenueByBrand(@Param("year") int year);

    @Query(value = "SELECT DISTINCT YEAR(placed_at) FROM orders ORDER BY 1 DESC", nativeQuery = true)
    List<Integer> findOrderYears();

    @EntityGraph(attributePaths = {"user"})
    @Query("SELECT o FROM Order o ORDER BY o.placedAt DESC")
    List<Order> findRecent(Pageable pageable);
}
