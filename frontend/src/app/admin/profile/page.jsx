'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { adminService } from '@/lib/api';
import { ProfileGuard, PasswordSecurityCard } from '@/components/ProfileShell';

function AdminProfileContent() {
  const { user, updateProfile } = useAuth();

  const [formState, setFormState] = useState(null);
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const res = await adminService.getStats();
        if (active && res.success && res.stats) {
          setStats(res.stats);
        }
      } catch {
        // Offline / demo fallback handled gracefully
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const activeForm = formState ?? {
    name: user?.name || '',
    phone: user?.phone || '',
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    const res = await updateProfile(activeForm);
    setSaving(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.message || 'Administrator profile updated.',
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header Banner */}
      <div className="page-header-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-rose-600 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-rose-600/30 shrink-0">
              {(user?.name || 'AD').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold border border-rose-500/30">
                  ADMINISTRATOR PROFILE
                </span>
                <span className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-bold border border-slate-700">
                  {user?.adminLevel || 'Operations'}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {user?.name}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin"
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow-lg shadow-rose-600/25"
            >
              Admin Dashboard
            </Link>
            <Link href="/analytics" className="btn-secondary">
              Platform Analytics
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

      {/* Governance Snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Retailer Accounts</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {stats?.totalUsers ?? '—'}
          </div>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Supplier Accounts</span>
          <div className="text-2xl font-black text-indigo-400 mt-1">
            {stats?.totalSuppliers ?? '—'}
          </div>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Pending Approvals</span>
          <div className="text-2xl font-black text-amber-400 mt-1">
            {stats?.pendingSuppliers ?? '—'}
          </div>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Total SKUs</span>
          <div className="text-2xl font-black text-white mt-1">
            {stats?.totalProducts ?? '—'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 content-card p-6">
          <h2 className="text-base font-bold text-white mb-1">Administrator Details</h2>
          <p className="text-[11px] text-slate-400 mb-5">
            Privilege level and role assignments are managed internally by SuperAdmin governance.
          </p>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                Administrator Name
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
                Administrator Email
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
                  Operations Phone
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={activeForm.phone}
                  onChange={(e) => setFormState({ ...activeForm, phone: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Governance Clearance
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.adminLevel || 'SuperAdmin'}
                  className="custom-input text-xs opacity-60 cursor-not-allowed"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow-lg shadow-rose-600/25 disabled:opacity-50"
            >
              {saving ? 'Saving Changes...' : 'Save Admin Profile'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-6">
          <PasswordSecurityCard />
        </div>
      </div>
    </main>
  );
}

export default function AdminProfilePage() {
  return (
    <ProfileGuard requiredRole="admin">
      <AdminProfileContent />
    </ProfileGuard>
  );
}
