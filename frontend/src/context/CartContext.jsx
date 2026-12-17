import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { cartApi } from '../api/services';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = { id: null, items: [], totalAmount: 0, totalItems: 0 };

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setCartLoading(true);
    try {
      const data = await cartApi.get();
      setCart(data);
      return data;
    } catch {
      return EMPTY_CART;
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (productId, quantity = 1) => {
    const updated = await cartApi.addItem(productId, quantity);
    setCart(updated);
    return updated;
  };

  const updateItemQuantity = async (itemId, quantity) => {
    const updated = await cartApi.updateItem(itemId, quantity);
    setCart(updated);
    return updated;
  };

  const removeItem = async (itemId) => {
    const updated = await cartApi.removeItem(itemId);
    setCart(updated);
    return updated;
  };

  const clearCart = async () => {
    await cartApi.clear();
    setCart(EMPTY_CART);
  };

  const resetLocalCart = () => setCart(EMPTY_CART);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        clearCart,
        resetLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
