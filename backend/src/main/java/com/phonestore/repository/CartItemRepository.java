package com.phonestore.repository;

import com.phonestore.entity.CartItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByCartIdAndProductId(Long cartId, Long productId);

    /** Lay cart item kem kiem tra quyen so huu: chi tra ve neu item thuoc gio hang cua user. */
    @Query("SELECT ci FROM CartItem ci WHERE ci.id = :itemId AND ci.cart.user.id = :userId")
    Optional<CartItem> findOwnedItem(@Param("itemId") Long itemId, @Param("userId") Long userId);

    @EntityGraph(attributePaths = {"product", "product.brand", "product.category"})
    @Query("SELECT ci FROM CartItem ci WHERE ci.cart.user.id = :userId ORDER BY ci.createdAt DESC, ci.id DESC")
    List<CartItem> findAllByUserId(@Param("userId") Long userId);
}
