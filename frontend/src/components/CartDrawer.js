'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { getImageUrl } from '@/lib/api';

export default function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    estimatedProfit,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isDrawerOpen) {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      <aside className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>Your Order Cart</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">Ready for 24-hour supplier dispatch</p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
            aria-label="Close cart drawer"
          >
            ✕
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-4xl mb-3">🛒</div>
              <p className="text-sm font-bold text-slate-200">Your cart is empty</p>
              <p className="text-xs text-slate-400 mt-1 mb-5">
                Browse the marketplace to add verified supplier SKUs to your cart.
              </p>
              <Link
                href="/marketplace"
                onClick={closeDrawer}
                className="btn-primary justify-center"
              >
                Explore Marketplace
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex gap-3"
              >
                <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden shrink-0">
                  {item.imageUrl ? (
                    <img
                      src={getImageUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-600">
                      No Img
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.productId}`}
                      onClick={closeDrawer}
                      className="text-xs font-bold text-white hover:text-indigo-400 line-clamp-1 transition"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-[11px] text-slate-500 hover:text-red-400 transition shrink-0"
                      title="Remove item"
                    >
                      ✕
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ₹{item.price.toLocaleString()} each
                  </p>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg bg-slate-900 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-white"
                      >
                        −
                      </button>
                      <span className="px-2.5 py-1 text-xs font-bold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-white"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-xs font-extrabold text-indigo-400">
                      ₹{(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-800 bg-slate-950/60 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal ({itemCount} units)</span>
                <span className="text-white font-bold">₹{subtotal.toLocaleString()}</span>
              </div>
              {estimatedProfit > 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Est. Retailer Margin</span>
                  <span className="text-emerald-400 font-bold">+₹{estimatedProfit.toLocaleString()}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="btn-secondary text-center justify-center"
              >
                View Cart
              </Link>
              <Link
                href="/cart#checkout"
                onClick={closeDrawer}
                className="btn-primary justify-center"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
