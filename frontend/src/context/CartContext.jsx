import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import cartService from '../services/cartService';
import useAuth from '../hooks/useAuth';

export const CartContext = createContext(null);

const EMPTY_CART = { items: [], totalQuantity: 0, subtotal: 0, allAvailable: true };

/** Gio hang cua khach hang dang nhap (du lieu luon lay tu Backend). */
export function CartProvider({ children }) {
  const { isCustomer } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isCustomer) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const data = await cartService.get();
      setCart(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useEffect(() => {
    refresh().catch(() => setCart(EMPTY_CART));
  }, [refresh]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    const data = await cartService.add(productId, quantity);
    setCart(data);
    return data;
  }, []);

  const updateItem = useCallback(async (itemId, quantity) => {
    const data = await cartService.update(itemId, quantity);
    setCart(data);
    return data;
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const data = await cartService.remove(itemId);
    setCart(data);
    return data;
  }, []);

  const clear = useCallback(async () => {
    const data = await cartService.clear();
    setCart(data);
    return data;
  }, []);

  const value = useMemo(() => ({ cart, loading, refresh, addItem, updateItem, removeItem, clear }),
    [cart, loading, refresh, addItem, updateItem, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
