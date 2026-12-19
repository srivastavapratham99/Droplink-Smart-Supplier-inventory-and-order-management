'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const ROLE_CONFIG = {
  supplier: {
    key: 'supplier',
    badge: 'SUPPLIER PORTAL',
    title: 'Supplier Sign In',
    registerTitle: 'Create Supplier Account',
    subtitle: 'Manage wholesale SKUs, live warehouse stock, and 24-hour fulfillment orders.',
    redirectTo: '/inventory',
    allowRegister: true,
    defaultEmail: 'supplier@apex.com',
    demoLabel: 'Apex Wholesale Ltd.',
    accentGlow: 'bg-indigo-500/15',
    badgeClass: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
    logoGradient: 'from-indigo-500 via-purple-500 to-violet-600 shadow-indigo-500/30',
    activeTabClass: 'bg-indigo-600 text-white shadow',
    submitBtnClass: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30',
    demoCardClass: 'border-indigo-500/30 text-indigo-300',
    demoPillClass: 'bg-indigo-500/20 text-indigo-400',
  },
  user: {
    key: 'user',
    badge: 'RETAILER / USER PORTAL',
    title: 'Retailer & User Sign In',
    registerTitle: 'Create Retailer Account',
    subtitle: 'Connect your storefront, import verified wholesale SKUs, and track customer orders.',
    redirectTo: '/my-store',
    allowRegister: true,
    defaultEmail: 'user@trendstore.com',
    demoLabel: 'TrendStore Retail Hub',
    accentGlow: 'bg-emerald-500/15',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    logoGradient: 'from-emerald-500 via-teal-500 to-cyan-600 shadow-emerald-500/30',
    activeTabClass: 'bg-emerald-600 text-white shadow',
    submitBtnClass: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30',
    demoCardClass: 'border-emerald-500/30 text-emerald-300',
    demoPillClass: 'bg-emerald-500/20 text-emerald-400',
  },
  admin: {
    key: 'admin',
    badge: 'ADMINISTRATOR PORTAL',
    title: 'Administrator Sign In',
    registerTitle: 'Administrator Sign In',
    subtitle: 'Restricted governance portal for supplier SLA approvals, user roles, and platform audits.',
    redirectTo: '/admin',
    allowRegister: false,
    defaultEmail: 'admin@droplink.com',
    demoLabel: 'Platform Ops HQ',
    accentGlow: 'bg-rose-500/15',
    badgeClass: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    logoGradient: 'from-rose-500 via-pink-500 to-red-600 shadow-rose-500/30',
    activeTabClass: 'bg-rose-600 text-white shadow',
    submitBtnClass: 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30',
    demoCardClass: 'border-rose-500/30 text-rose-300',
    demoPillClass: 'bg-rose-500/20 text-rose-400',
  },
};

const OTHER_PORTALS = [
  { key: 'supplier', label: 'Supplier Portal', href: '/supplier/login' },
  { key: 'user', label: 'Retailer / User Portal', href: '/user/login' },
  { key: 'admin', label: 'Admin Portal', href: '/admin/login' },
];

export default function RoleAuthPage({ role = 'user' }) {
  const config = ROLE_CONFIG[role] || ROLE_CONFIG.user;
  const router = useRouter();
  const { login, register, loginAsDemo } = useAuth();

  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: config.defaultEmail,
    password: 'password123',
    phone: '',
    companyName: '',
    storeName: '',
    storePlatform: 'Shopify',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleModeChange = (newMode) => {
    if (newMode === 'register' && !config.allowRegister) return;
    setMode(newMode);
    setErrorMsg('');
    setSuccessMsg('');
    if (newMode === 'register') {
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        companyName: '',
        storeName: '',
        storePlatform: 'Shopify',
      });
    } else {
      setFormData((prev) => ({
        ...prev,
        email: config.defaultEmail,
        password: 'password123',
      }));
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'register' && !config.allowRegister) {
      setErrorMsg('Admin accounts cannot be created publicly. Sign in with an authorized admin account.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await login(formData.email, formData.password, config.key);
        if (res?.success) {
          setSuccessMsg(`Authenticated as ${config.key.toUpperCase()}. Redirecting...`);
          setTimeout(() => router.push(config.redirectTo), 450);
        } else {
          setErrorMsg(res?.message || 'Invalid email or password');
        }
      } else {
        const res = await register({
          ...formData,
          role: config.key,
        });
        if (res?.success) {
          setSuccessMsg(`${config.key.toUpperCase()} account created! Redirecting...`);
          setTimeout(() => router.push(config.redirectTo), 450);
        } else {
          setErrorMsg(res?.message || 'Registration failed. Please check form fields.');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = () => {
    setErrorMsg('');
    const profile = loginAsDemo(config.key);
    setSuccessMsg(`Demo session active: ${profile.name}`);
    setTimeout(() => router.push(config.redirectTo), 400);
  };

  return (
    <main className="max-w-lg mx-auto px-4 py-12">
      <div className="content-card p-8 shadow-2xl relative overflow-hidden">
        <div className={`absolute -top-24 -right-24 w-52 h-52 ${config.accentGlow} rounded-full blur-3xl pointer-events-none`} />

        {/* Portal Header */}
        <div className="text-center mb-7">
          <div className={`inline-flex h-12 w-12 rounded-2xl bg-gradient-to-tr ${config.logoGradient} items-center justify-center text-white font-black text-xl mb-3 shadow-lg`}>
            DL
          </div>
          <div>
            <span className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border mb-2.5 ${config.badgeClass}`}>
              {config.badge}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {mode === 'login' ? config.title : config.registerTitle}
          </h1>
          <p className="text-xs text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
            {config.subtitle}
          </p>
        </div>

        {/* Mode Toggle (Suppliers & Users only) */}
        {config.allowRegister ? (
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => handleModeChange('login')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'login' ? config.activeTabClass : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('register')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'register' ? config.activeTabClass : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="mb-6 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-200/90 leading-relaxed">
            <strong className="text-rose-300">Restricted Access:</strong> Administrator accounts cannot be publicly registered. New admins are provisioned internally from the Admin Dashboard.
          </div>
        )}

        {/* Feedback Alerts */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium flex items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg('')} className="text-red-400 font-bold shrink-0">
              ✕
            </button>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium">
            {successMsg}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                Full Name / Primary Contact
              </label>
              <input
                type="text"
                name="name"
                required
                placeholder="e.g. Rahul Sharma"
                value={formData.name}
                onChange={handleChange}
                className="custom-input text-xs"
              />
            </div>
          )}

          <div>
            <label className="text-xs text-slate-300 font-semibold block mb-1.5">Email Address</label>
            <input
              type="email"
              name="email"
              required
              placeholder="name@company.com"
              value={formData.email}
              onChange={handleChange}
              className="custom-input text-xs"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs text-slate-300 font-semibold">Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[11px] text-indigo-400 hover:underline"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              className="custom-input text-xs"
            />
          </div>

          {mode === 'register' && config.key === 'supplier' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                  Company / Warehouse Name
                </label>
                <input
                  type="text"
                  name="companyName"
                  required
                  placeholder="e.g. Apex Wholesale Ltd."
                  value={formData.companyName}
                  onChange={handleChange}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                  Business Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                  className="custom-input text-xs"
                />
              </div>
            </div>
          )}

          {mode === 'register' && config.key === 'user' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                  Retail Store Name
                </label>
                <input
                  type="text"
                  name="storeName"
                  required
                  placeholder="e.g. TrendStore Retail"
                  value={formData.storeName}
                  onChange={handleChange}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                  Store Platform
                </label>
                <select
                  name="storePlatform"
                  value={formData.storePlatform}
                  onChange={handleChange}
                  className="custom-input text-xs"
                >
                  <option value="Shopify">Shopify</option>
                  <option value="WooCommerce">WooCommerce</option>
                  <option value="Amazon">Amazon</option>
                  <option value="Custom Store">Custom Store</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3 px-4 rounded-xl text-white font-bold text-xs transition shadow-lg mt-2 disabled:opacity-50 ${config.submitBtnClass}`}
          >
            {submitting
              ? 'Authenticating...'
              : mode === 'login'
              ? config.title
              : config.registerTitle}
          </button>
        </form>

        {/* Single-Role Demo Access */}
        <div className="mt-7 pt-5 border-t border-slate-800">
          <p className="text-[10px] text-slate-400 uppercase font-bold text-center tracking-wider mb-2.5">
            Quick Demo Access ({config.key})
          </p>
          <button
            type="button"
            onClick={handleDemoLogin}
            className={`w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 border rounded-xl text-xs font-semibold flex items-center justify-between transition ${config.demoCardClass}`}
          >
            <span>
              Continue as Demo <strong>{config.demoLabel}</strong>
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded ${config.demoPillClass}`}>
              Instant
            </span>
          </button>
        </div>

        {/* Switch Portal Links */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <Link href="/login" className="hover:text-white transition">
            All Portals
          </Link>
          <div className="flex items-center gap-3">
            {OTHER_PORTALS.filter((p) => p.key !== config.key).map((portal) => (
              <Link key={portal.key} href={portal.href} className="hover:text-white transition">
                {portal.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
