import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { resolveColorHex } from '../utils/format';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'atelier_cart';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  const addToCart = (
    product,
    color,
    size,
    quantity = 1,
    variantImage = '',
    variantColorHex = ''
  ) => {
    const matchedVariant = product.variants?.find(
      (v) => v.color.toLowerCase() === String(color || '').trim().toLowerCase() && v.size === size
    );
    const matchedColorVariant = product.colorVariants?.find(
      (cv) =>
        String(cv.colorName || '').trim().toLowerCase() ===
        String(color || '').trim().toLowerCase()
    );
    const resolvedImage =
      variantImage ||
      matchedColorVariant?.images?.[0] ||
      product.images?.[0]?.url ||
      product.image ||
      '';
    const resolvedColorHex =
      variantColorHex ||
      resolveColorHex(
        color,
        matchedColorVariant?.colorHex || matchedVariant?.colorHex
      );
    const maxStock = matchedVariant?.stock ?? 10;

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product._id && i.color === color && i.size === size
      );

      if (idx > -1) {
        const updated = [...prev];
        const nextQty = Math.min(updated[idx].quantity + quantity, maxStock);
        updated[idx] = {
          ...updated[idx],
          quantity: nextQty,
          maxStock,
          image: resolvedImage || updated[idx].image,
          colorHex: resolvedColorHex || updated[idx].colorHex,
        };
        return updated;
      }

      return [
        ...prev,
        {
          productId: product._id,
          slug: product.slug,
          title: product.title,
          price: product.price,
          image: resolvedImage,
          color,
          colorHex: resolvedColorHex,
          size,
          quantity: Math.min(quantity, Math.max(1, maxStock)),
          maxStock,
        },
      ];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId, color, size, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (
            item.productId === productId &&
            item.color === color &&
            item.size === size
          ) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return {
              ...item,
              quantity: Math.min(nextQty, item.maxStock || 99),
            };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId, color, size) => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.color === color &&
            item.size === size
          )
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
    setPromoError('');
  };

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  // Re-validate active coupon if subtotal drops below minOrderAmount or cart empties
  useEffect(() => {
    if (!appliedCoupon) return;
    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setPromoError('');
      return;
    }
    if (subtotal < (appliedCoupon.minOrderAmount || 0)) {
      setPromoError(
        `Promo ${appliedCoupon.code} removed: requires minimum order of ₹${appliedCoupon.minOrderAmount.toLocaleString('en-IN')}.`
      );
      setAppliedCoupon(null);
    }
  }, [subtotal, appliedCoupon]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    return Math.round((subtotal * appliedCoupon.discountPercent) / 100);
  }, [appliedCoupon, subtotal]);

  const finalTotal = useMemo(
    () => Math.max(0, subtotal - discountAmount),
    [subtotal, discountAmount]
  );

  const applyPromoCode = async (code) => {
    setPromoError('');
    try {
      const { data } = await api.post('/coupons/validate', {
        code,
        orderAmount: subtotal,
      });
      setAppliedCoupon(data.coupon);
      return data;
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to apply promo code.';
      setPromoError(msg);
      throw new Error(msg);
    }
  };

  const removePromoCode = () => {
    setAppliedCoupon(null);
    setPromoError('');
  };

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
        appliedCoupon,
        discountAmount,
        finalTotal,
        promoError,
        applyPromoCode,
        removePromoCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
};
