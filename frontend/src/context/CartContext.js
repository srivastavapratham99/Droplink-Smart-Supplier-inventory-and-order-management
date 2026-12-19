'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { cartService } from '@/lib/api';

const CartContext = createContext(null);

function normalizeCartItem(product, quantity = 1) {
  const id = (product._id || product.product || product.id || '').toString();
  const imageUrl = product.imageUrl || product.images?.[0]?.url || '';
  return {
    productId: id,
    name: product.name || 'Product',
    sku: product.sku || '',
    category: product.category || 'General',
    price: Number(product.basePrice ?? product.price) || 0,
    costPrice: Number(product.costPrice) || 0,
    stock: product.stock !== undefined ? Number(product.stock) : 999,
    supplierName: product.supplier?.companyName || product.supplierName || 'Verified Supplier',
    imageUrl,
    quantity: Math.max(1, Number(quantity) || 1),
  };
}

function mapServerItems(serverItems = []) {
  return serverItems.map((entry) => {
    const prod = entry.product && typeof entry.product === 'object' ? entry.product : null;
    const productId = (prod?._id || entry.product || '').toString();
    return {
      productId,
      name: prod?.name || entry.name || 'Product',
      sku: prod?.sku || entry.sku || '',
      category: prod?.category || 'General',
      price: Number(prod?.basePrice ?? entry.price) || 0,
      costPrice: Number(prod?.costPrice ?? entry.costPrice) || 0,
      stock: prod?.stock !== undefined ? Number(prod.stock) : 999,
      supplierName: entry.supplierName || 'Verified Supplier',
      imageUrl: prod?.imageUrl || prod?.images?.[0]?.url || entry.imageUrl || '',
      quantity: Math.max(1, Number(entry.quantity) || 1),
    };
  });
}

function getStorageKey(user) {
  const uid = user?._id || user?.id;
  return uid ? `droplink_cart_${uid}` : 'droplink_cart_guest';
}

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const storageKey = getStorageKey(user);

  const persistLocal = (nextItems) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, JSON.stringify(nextItems));
    }
  };

  // Load cart when user changes (async so we never call setState synchronously inside effect)
  useEffect(() => {
    let active = true;

    async function loadCart() {
      let localItems = [];
      if (typeof window !== 'undefined') {
        try {
          localItems = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch {
          localItems = [];
        }
      }

      if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
        try {
          const res = await cartService.getCart();
          if (active && res.success && res.data && Array.isArray(res.data.items)) {
            const serverMapped = mapServerItems(res.data.items);
            if (serverMapped.length > 0) {
              setItems(serverMapped);
              if (typeof window !== 'undefined') {
                localStorage.setItem(storageKey, JSON.stringify(serverMapped));
              }
              return;
            }
          }
        } catch {
          // Backend offline or unavailable; fall back to localStorage cart
        }
      }

      if (active) {
        setItems(Array.isArray(localItems) ? localItems : []);
      }
    }

    loadCart();
    return () => {
      active = false;
    };
  }, [storageKey, isAuthenticated, user?.token]);

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  const addItem = async (product, quantity = 1, { openCartDrawer = true } = {}) => {
    const normalized = normalizeCartItem(product, quantity);
    if (!normalized.productId) return { success: false, message: 'Invalid product' };

    if (normalized.stock <= 0) {
      return { success: false, message: 'This product is currently out of stock' };
    }

    let nextItems = [];
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === normalized.productId);
      if (existing) {
        const cappedQty = Math.min(normalized.stock, existing.quantity + normalized.quantity);
        nextItems = prev.map((i) =>
          i.productId === normalized.productId ? { ...i, ...normalized, quantity: cappedQty } : i
        );
      } else {
        const cappedQty = Math.min(normalized.stock, normalized.quantity);
        nextItems = [...prev, { ...normalized, quantity: cappedQty }];
      }
      persistLocal(nextItems);
      return nextItems;
    });

    if (openCartDrawer) {
      setIsDrawerOpen(true);
    }

    if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
      try {
        await cartService.addItem(normalized.productId, normalized.quantity);
      } catch {
        // Keep local cart optimistic when backend is offline
      }
    }

    return { success: true };
  };

  const updateQuantity = async (productId, nextQuantity) => {
    const qty = parseInt(nextQuantity, 10);
    if (Number.isNaN(qty)) return;

    if (qty <= 0) {
      return removeItem(productId);
    }

    setItems((prev) => {
      const updated = prev.map((item) => {
        if (item.productId !== productId) return item;
        const maxStock = item.stock > 0 ? item.stock : qty;
        return { ...item, quantity: Math.min(maxStock, qty) };
      });
      persistLocal(updated);
      return updated;
    });

    if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
      try {
        await cartService.updateQuantity(productId, qty);
      } catch {
        // Offline fallback kept
      }
    }
  };

  const removeItem = async (productId) => {
    setItems((prev) => {
      const updated = prev.filter((item) => item.productId !== productId);
      persistLocal(updated);
      return updated;
    });

    if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
      try {
        await cartService.removeItem(productId);
      } catch {
        // Offline fallback kept
      }
    }
  };

  const clearCart = async () => {
    setItems([]);
    persistLocal([]);

    if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
      try {
        await cartService.clearCart();
      } catch {
        // Offline fallback kept
      }
    }
  };

  const checkout = async (shippingInfo) => {
    if (items.length === 0) {
      return { success: false, message: 'Your cart is empty.' };
    }

    setSyncing(true);
    try {
      let createdOrderNumber = `ORD-${Date.now().toString().slice(-6)}`;
      let finalTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

      if (isAuthenticated && user?.token && !String(user.token).startsWith('custom-jwt-')) {
        try {
          const res = await cartService.checkout({
            customerName: shippingInfo.customerName,
            customerPhone: shippingInfo.customerPhone,
            shippingAddress: shippingInfo.shippingAddress,
            retailerStore: shippingInfo.retailerStore || user?.storeName || user?.name || 'Droplink Direct',
            notes: shippingInfo.notes || '',
            items: items.map((i) => ({
              product: i.productId,
              name: i.name,
              quantity: i.quantity,
            })),
          });
          if (res.success && res.data) {
            createdOrderNumber = res.data.orderNumber || createdOrderNumber;
            finalTotal = res.data.totalAmount ?? finalTotal;
          }
        } catch (err) {
          // If backend returned a validation/stock error (400/404), surface it
          if (err.message && (err.message.includes('Insufficient stock') || err.message.includes('no longer available'))) {
            return { success: false, message: err.message };
          }
          // Otherwise continue with local order recording so offline/demo mode works
        }
      }

      const localOrderRecord = {
        id: createdOrderNumber,
        status: 'Pending',
        retailerStore: shippingInfo.retailerStore || user?.storeName || user?.name || 'Droplink Direct',
        date: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        totalAmount: finalTotal,
        items: items.map((i) => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          qty: i.quantity,
          imageUrl: i.imageUrl,
        })),
        customerName: shippingInfo.customerName,
        customerPhone: shippingInfo.customerPhone || '',
        shippingAddress: shippingInfo.shippingAddress,
        trackingNumber: '',
      };

      if (typeof window !== 'undefined') {
        const existingOrders = JSON.parse(localStorage.getItem('droplink_orders') || '[]');
        localStorage.setItem('droplink_orders', JSON.stringify([localOrderRecord, ...existingOrders]));
      }

      await clearCart();
      setIsDrawerOpen(false);
      return { success: true, order: localOrderRecord };
    } finally {
      setSyncing(false);
    }
  };

  const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );
  const estimatedProfit = items.reduce((sum, item) => {
    const unitMargin = item.costPrice > 0 ? Math.max(0, item.price - item.costPrice) : 0;
    return sum + unitMargin * (Number(item.quantity) || 0);
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        estimatedProfit,
        isDrawerOpen,
        syncing,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
