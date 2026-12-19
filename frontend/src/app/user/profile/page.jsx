'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { ProfileGuard, PasswordSecurityCard } from '@/components/ProfileShell';

function RetailerProfileContent() {
  const { user, updateProfile } = useAuth();
  const { itemCount } = useCart();

  const [formState, setFormState] = useState(null);
  const [ordersCount, setOrdersCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadLocalMetrics() {
      if (typeof window !== 'undefined') {
        try {
          const orders = JSON.parse(localStorage.getItem('droplink_orders') || '[]');
          if (active) setOrdersCount(Array.isArray(orders) ? orders.length : 0);
        } catch {
          if (active) setOrdersCount(0);
        }
      }
    }
    loadLocalMetrics();
    return () => {
      active = false;
    };
  }, []);

  const activeForm = formState ?? {
    name: user?.name || '',
    phone: user?.phone || '',
    storeName: user?.storeName || '',
    storePlatform: user?.storePlatform || 'Shopify',
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    const res = await updateProfile(activeForm);
    setSaving(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.message || 'Retailer profile updated.',
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header Banner */}
      <div className="page-header-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-emerald-600 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-emerald-600/30 shrink-0">
              {(user?.name || 'RT').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  RETAILER / USER PROFILE
                </span>
                <span className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-700">
                  {activeForm.storePlatform || 'Shopify'}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {activeForm.storeName || user?.name}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/my-store"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-600/25"
            >
              My Store Sync
            </Link>
            <Link href="/orders" className="btn-secondary">
              My Orders
            </Link>
          </div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`mb-6 p-3.5 rounded-2xl border text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Storefront Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Synced Products</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {user?.importedProductsCount || 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Active SKUs pushed to storefront</p>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Placed Orders</span>
          <div className="text-2xl font-black text-white mt-1">{ordersCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Tracked in Droplink Orders</p>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Items in Cart</span>
          <div className="text-2xl font-black text-indigo-400 mt-1">{itemCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            <Link href="/cart" className="text-indigo-400 hover:underline">
              Open Order Cart →
            </Link>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Store & Account Form */}
        <div className="lg:col-span-7 content-card p-6">
          <h2 className="text-base font-bold text-white mb-1">
            Retailer Identity &amp; Store Connection
          </h2>
          <p className="text-[11px] text-slate-400 mb-5">
            Configure your primary contact details and connected e-commerce storefront.
          </p>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={activeForm.name}
                  onChange={(e) => setFormState({ ...activeForm, name: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={activeForm.phone}
                  onChange={(e) => setFormState({ ...activeForm, phone: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                Account Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="custom-input text-xs opacity-60 cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Retail Store Name
                </label>
                <input
                  type="text"
                  required
                  value={activeForm.storeName}
                  onChange={(e) => setFormState({ ...activeForm, storeName: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  E-Commerce Platform
                </label>
                <select
                  value={activeForm.storePlatform}
                  onChange={(e) => setFormState({ ...activeForm, storePlatform: e.target.value })}
                  className="custom-input text-xs"
                >
                  <option value="Shopify">Shopify</option>
                  <option value="WooCommerce">WooCommerce</option>
                  <option value="Amazon">Amazon</option>
                  <option value="Custom Store">Custom Store</option>
                  <option value="None">None</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-600/25 disabled:opacity-50"
            >
              {saving ? 'Saving Changes...' : 'Save Retailer Profile'}
            </button>
          </form>
        </div>

        {/* Security Card */}
        <div className="lg:col-span-5">
          <PasswordSecurityCard />
        </div>
      </div>
    </main>
  );
}

export default function UserProfilePage() {
  return (
    <ProfileGuard requiredRole="user">
      <RetailerProfileContent />
    </ProfileGuard>
  );
}
