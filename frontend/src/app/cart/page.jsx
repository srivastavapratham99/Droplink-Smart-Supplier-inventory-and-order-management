'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { getImageUrl } from '@/lib/api';

export default function CartPage() {
  const { user, isAuthenticated } = useAuth();
  const {
    items,
    itemCount,
    subtotal,
    estimatedProfit,
    syncing,
    updateQuantity,
    removeItem,
    clearCart,
    checkout,
  } = useCart();

  const [shipping, setShipping] = useState({
    customerName: '',
    customerPhone: '',
    retailerStore: '',
    shippingAddress: '',
    notes: '',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const customerName = shipping.customerName.trim() || user?.name || '';
    const shippingAddress = shipping.shippingAddress.trim();

    if (!customerName || !shippingAddress) {
      setErrorMsg('Please enter both customer name and shipping address.');
      return;
    }

    const res = await checkout({
      customerName,
      customerPhone: shipping.customerPhone,
      retailerStore: shipping.retailerStore || user?.storeName || user?.name || 'Droplink Direct',
      shippingAddress,
      notes: shipping.notes,
    });

    if (res.success && res.order) {
      setPlacedOrder(res.order);
      setShipping({
        customerName: '',
        customerPhone: '',
        retailerStore: '',
        shippingAddress: '',
        notes: '',
      });
    } else {
      setErrorMsg(res.message || 'Could not place order.');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header Card */}
      <div className="page-header-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <span className="px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30 inline-block mb-1.5">
              CART &amp; ORDER CHECKOUT
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Wholesale &amp; Dropship Order Cart
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Review selected SKUs, adjust order quantities, and dispatch directly to verified suppliers.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/marketplace" className="btn-secondary">
              ← Continue Browsing
            </Link>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold transition"
              >
                Clear Cart
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Order Confirmation State */}
      {placedOrder && (
        <div className="content-card p-8 mb-8 border border-emerald-500/30 bg-emerald-500/5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="glass-badge bg-emerald-500/20 text-emerald-300 border-emerald-500/30 mb-3">
                Order Confirmed
              </span>
              <h2 className="text-xl font-extrabold text-white">
                Order {placedOrder.id} Placed Successfully
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Fulfillment queued for <strong className="text-white">{placedOrder.customerName}</strong> ({placedOrder.items.length} SKU{placedOrder.items.length > 1 ? 's' : ''}) · Total:{' '}
                <strong className="text-emerald-400">₹{placedOrder.totalAmount.toLocaleString()}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/orders" className="btn-primary">
                Track in Orders
              </Link>
              <Link href="/marketplace" className="btn-secondary">
                Back to Marketplace
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Empty Cart */}
      {items.length === 0 ? (
        <div className="content-card p-14 text-center">
          <div className="text-5xl mb-3">🛒</div>
          <h2 className="text-lg font-bold text-white">Your Cart Is Empty</h2>
          <p className="text-xs text-slate-400 mt-1 mb-6 max-w-md mx-auto">
            Add products from the Droplink Marketplace to calculate order totals, margin previews, and submit fulfillment requests.
          </p>
          <Link href="/marketplace" className="btn-primary">
            Explore Product Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Cart Items */}
          <div className="lg:col-span-7 space-y-4">
            {items.map((item) => (
              <div
                key={item.productId}
                className="content-card p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shrink-0">
                  {item.imageUrl ? (
                    <img
                      src={getImageUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-600">
                      No Image
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                        {item.category}
                      </span>
                      <Link
                        href={`/products/${item.productId}`}
                        className="block text-sm font-bold text-white hover:text-indigo-400 transition mt-0.5"
                      >
                        {item.name}
                      </Link>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Supplier: {item.supplierName} {item.sku ? `· SKU: ${item.sku}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-xs text-slate-400 hover:text-red-400 transition shrink-0"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-xl bg-slate-950 border border-slate-800">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                        >
                          −
                        </button>
                        <span className="px-3 py-1.5 text-xs font-bold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        ₹{item.price.toLocaleString()} / unit
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Line Total
                      </span>
                      <span className="text-base font-extrabold text-white">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Order Summary & Checkout Form */}
          <div id="checkout" className="lg:col-span-5 space-y-6">
            <div className="content-card p-6">
              <h2 className="text-base font-bold text-white mb-4">Order Summary</h2>

              <div className="space-y-2.5 text-xs pb-4 border-b border-slate-800">
                <div className="flex justify-between text-slate-400">
                  <span>Items ({itemCount} units)</span>
                  <span className="text-white font-semibold">₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>24h White-Label Dispatch</span>
                  <span className="text-emerald-400 font-semibold">Free</span>
                </div>
                {estimatedProfit > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated Retailer Profit</span>
                    <span className="text-emerald-400 font-bold">
                      +₹{estimatedProfit.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-baseline py-4">
                <span className="text-sm font-bold text-white">Total Payable</span>
                <span className="text-2xl font-black text-indigo-400">
                  ₹{subtotal.toLocaleString()}
                </span>
              </div>

              {!isAuthenticated && (
                <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center justify-between gap-2">
                  <span>Sign in to sync orders with your account.</span>
                  <Link href="/user/login" className="font-bold underline shrink-0">
                    Sign In
                  </Link>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCheckout} className="space-y-3.5">
                <div>
                  <label className="text-xs text-slate-300 font-semibold block mb-1">
                    Recipient / Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={user?.name || 'e.g. Aarav Verma'}
                    value={shipping.customerName}
                    onChange={(e) => setShipping({ ...shipping, customerName: e.target.value })}
                    className="custom-input text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-300 font-semibold block mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={shipping.customerPhone}
                      onChange={(e) => setShipping({ ...shipping, customerPhone: e.target.value })}
                      className="custom-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-semibold block mb-1">
                      Store Label
                    </label>
                    <input
                      type="text"
                      placeholder={user?.storeName || 'TrendStore Hub'}
                      value={shipping.retailerStore}
                      onChange={(e) => setShipping({ ...shipping, retailerStore: e.target.value })}
                      className="custom-input text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-semibold block mb-1">
                    Shipping Address
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Street, Apartment/Building, City, State, PIN Code"
                    value={shipping.shippingAddress}
                    onChange={(e) => setShipping({ ...shipping, shippingAddress: e.target.value })}
                    className="custom-input text-xs resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-semibold block mb-1">
                    Dispatch Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="White-label invoice or handling instructions"
                    value={shipping.notes}
                    onChange={(e) => setShipping({ ...shipping, notes: e.target.value })}
                    className="custom-input text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={syncing}
                  className="w-full btn-primary justify-center py-3 text-xs mt-2 disabled:opacity-50"
                >
                  {syncing ? 'Placing Order...' : `Place Order (₹${subtotal.toLocaleString()})`}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
