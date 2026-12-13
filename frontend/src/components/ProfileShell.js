'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/lib/api';

const ROLE_META = {
  supplier: {
    label: 'Wholesale Supplier',
    badge: 'SUPPLIER ACCOUNT',
    loginHref: '/supplier/login',
    profileHref: '/supplier/profile',
    accentBorder: 'border-indigo-500/30',
    badgeClass: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
    btnClass: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30',
  },
  user: {
    label: 'Retailer / User',
    badge: 'RETAILER ACCOUNT',
    loginHref: '/user/login',
    profileHref: '/user/profile',
    accentBorder: 'border-emerald-500/30',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30',
  },
  admin: {
    label: 'Platform Administrator',
    badge: 'ADMIN ACCOUNT',
    loginHref: '/admin/login',
    profileHref: '/admin/profile',
    accentBorder: 'border-rose-500/30',
    badgeClass: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    btnClass: 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30',
  },
};

export function ProfileGuard({ requiredRole, children }) {
  const router = useRouter();
  const { user, role, isAuthenticated, loading, logout } = useAuth();
  const meta = ROLE_META[requiredRole] || ROLE_META.user;

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-20 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-11 h-11 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400">Loading {meta.label.toLowerCase()} profile...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 min-h-[70vh] flex items-center justify-center">
        <div className="w-full p-8 sm:p-12 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl text-center">
          <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border mb-4 inline-block ${meta.badgeClass}`}>
            {meta.badge}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            {meta.label} Profile Sign In
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed mb-6">
            Sign in with your {meta.label.toLowerCase()} credentials to view and manage your account profile.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={meta.loginHref}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-white font-bold text-xs transition shadow-lg text-center ${meta.btnClass}`}
            >
              Go to {meta.label} Sign In
            </Link>
            <Link
              href="/marketplace"
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition text-center"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const normalizedRole = role === 'retailer' ? 'user' : role;
  if (normalizedRole !== requiredRole) {
    const ownMeta = ROLE_META[normalizedRole] || ROLE_META.user;
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 min-h-[70vh] flex items-center justify-center">
        <div className={`w-full p-8 sm:p-12 rounded-3xl bg-slate-900/90 border shadow-2xl text-center ${meta.accentBorder}`}>
          <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/30 mb-4 inline-block">
            Role Restricted (403)
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            {meta.label} Profile Only
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed mb-6">
            You are currently signed in as <strong className="text-white">{user?.name}</strong> ({normalizedRole.toUpperCase()}). Open your own profile workspace or sign out to switch accounts.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={ownMeta.profileHref}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-white font-bold text-xs transition shadow-lg text-center ${ownMeta.btnClass}`}
            >
              Open My {ownMeta.label} Profile
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push(meta.loginHref);
              }}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition"
            >
              Sign Out &amp; Switch
            </button>
          </div>
        </div>
      </main>
    );
  }

  return children;
}

export function PasswordSecurityCard() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isDemoOrLocal =
    !user?.token ||
    String(user.token).startsWith('demo-token-') ||
    String(user.token).startsWith('custom-jwt-');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await authService.changePassword(form.currentPassword, form.newPassword);
      if (res.success) {
        setSuccess(res.message || 'Password updated successfully.');
        setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="content-card p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-white">Security &amp; Password</h2>
          <p className="text-[11px] text-slate-400">
            Update your account password to keep your portal secure.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          className="text-[11px] text-indigo-400 hover:underline shrink-0"
        >
          {showPasswords ? 'Hide' : 'Show'}
        </button>
      </div>

      {isDemoOrLocal && (
        <div className="mb-4 p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400">
          Demo / local preview accounts use standard password <code className="text-slate-200">password123</code>. Register a live database account to manage persisted passwords.
        </div>
      )}

      {error && (
        <div className="mb-3 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs text-slate-300 font-semibold block mb-1">Current Password</label>
          <input
            type={showPasswords ? 'text' : 'password'}
            required
            placeholder="••••••••"
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            className="custom-input text-xs"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-300 font-semibold block mb-1">New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Min 6 characters"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              className="custom-input text-xs"
            />
          </div>
          <div>
            <label className="text-xs text-slate-300 font-semibold block mb-1">Confirm Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="custom-input text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving || isDemoOrLocal}
          className="btn-secondary text-xs disabled:opacity-40"
        >
          {saving ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
