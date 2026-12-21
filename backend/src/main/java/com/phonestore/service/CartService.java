package com.phonestore.service;

import com.phonestore.dto.request.CartItemRequest;
import com.phonestore.dto.request.UpdateCartItemRequest;
import com.phonestore.dto.response.CartItemResponse;
import com.phonestore.dto.response.CartResponse;
import com.phonestore.entity.Cart;
import com.phonestore.entity.CartItem;
import com.phonestore.entity.Product;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.repository.CartItemRepository;
import com.phonestore.repository.CartRepository;
import com.phonestore.repository.ProductRepository;
import com.phonestore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/** Gio hang: moi khach hang co 1 gio; gia luon lay tu bang products tai thoi diem xem. */
@Service
@RequiredArgsConstructor
public class CartService {

    public static final int MAX_QUANTITY_PER_ITEM = 99;

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        return buildResponse(cartItemRepository.findAllByUserId(userId));
    }

    @Transactional
    public CartResponse addItem(Long userId, CartItemRequest req) {
        Product product = productRepository.findWithBrandAndCategoryById(req.productId())
                .filter(CartService::isSellable)
                .orElseThrow(() -> new ResourceNotFoundException("Sản phẩm không tồn tại hoặc đã ngừng kinh doanh"));
        if (product.getStockQuantity() <= 0) {
            throw new BadRequestException("Sản phẩm \"" + product.getName() + "\" đã hết hàng");
        }
        Cart cart = getOrCreateCart(userId);
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId()).orElse(null);
        int current = item == null ? 0 : item.getQuantity();
        int newQty = current + req.quantity();
        if (newQty > MAX_QUANTITY_PER_ITEM) {
            throw new BadRequestException("Mỗi sản phẩm chỉ được đặt tối đa " + MAX_QUANTITY_PER_ITEM + " chiếc");
        }
        if (newQty > product.getStockQuantity()) {
            throw new BadRequestException("Chỉ còn " + product.getStockQuantity() + " sản phẩm trong kho"
                    + (current > 0 ? " (giỏ hàng của bạn đã có " + current + ")" : ""));
        }
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
        }
        item.setQuantity(newQty);
        cartItemRepository.save(item);
        return getCart(userId);
    }

    @Transactional
    public CartResponse updateItem(Long userId, Long itemId, UpdateCartItemRequest req) {
        CartItem item = findOwned(userId, itemId);
        Product product = item.getProduct();
        if (req.quantity() > product.getStockQuantity()) {
            throw new BadRequestException("Chỉ còn " + product.getStockQuantity() + " sản phẩm \""
                    + product.getName() + "\" trong kho");
        }
        item.setQuantity(req.quantity());
        return getCart(userId);
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long itemId) {
        CartItem item = findOwned(userId, itemId);
        item.getCart().getItems().remove(item);
        cartItemRepository.delete(item);
        cartItemRepository.flush();
        return getCart(userId);
    }

    @Transactional
    public CartResponse clear(Long userId) {
        cartRepository.findByUserId(userId).ifPresent(cart -> cart.getItems().clear());
        cartRepository.flush();
        return new CartResponse(List.of(), 0, BigDecimal.ZERO, true);
    }

    // ===================== HELPER (dung chung voi OrderService) =====================

    Cart getOrCreateCart(Long userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setUser(userRepository.getReferenceById(userId));
            return cartRepository.save(cart);
        });
    }

    private CartItem findOwned(Long userId, Long itemId) {
        return cartItemRepository.findOwnedItem(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));
    }

    static boolean isSellable(Product p) {
        return p.isActive() && p.getBrand().isActive() && p.getCategory().isActive();
    }

    static CartItemResponse toItemResponse(CartItem ci) {
        Product p = ci.getProduct();
        BigDecimal unit = p.getSellingPrice();
        String warning = null;
        if (!isSellable(p)) {
            warning = "Sản phẩm đã ngừng kinh doanh";
        } else if (p.getStockQuantity() <= 0) {
            warning = "Sản phẩm đã hết hàng";
        } else if (ci.getQuantity() > p.getStockQuantity()) {
            warning = "Chỉ còn " + p.getStockQuantity() + " sản phẩm trong kho";
        }
        return new CartItemResponse(ci.getId(), p.getId(), p.getName(), p.getSlug(), p.getBrand().getName(),
                p.getThumbnailUrl(), p.getPrice(), unit, ci.getQuantity(),
                unit.multiply(BigDecimal.valueOf(ci.getQuantity())), p.getStockQuantity(), warning == null, warning);
    }

    static CartResponse buildResponse(List<CartItem> items) {
        List<CartItemResponse> list = items.stream().map(CartService::toItemResponse).toList();
        int qty = list.stream().mapToInt(CartItemResponse::quantity).sum();
        BigDecimal subtotal = list.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean allAvailable = list.stream().allMatch(CartItemResponse::available);
        return new CartResponse(list, qty, subtotal, allAvailable);
    }
}
