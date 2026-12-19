'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { supplierService } from '@/lib/api';
import { ProfileGuard, PasswordSecurityCard } from '@/components/ProfileShell';

function SupplierProfileContent() {
  const { user, updateProfile } = useAuth();

  const [accountForm, setAccountForm] = useState(null);
  const [supplierForm, setSupplierForm] = useState(null);
  const [hasServerSupplierDoc, setHasServerSupplierDoc] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(
    user?.isVerifiedSupplier ? 'verified' : 'pending'
  );
  const [catalogStats, setCatalogStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalStockUnits: 0,
  });

  const [savingAccount, setSavingAccount] = useState(false);
  const [savingBusiness, setSavingBusiness] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadSupplierDetails() {
      try {
        const res = await supplierService.getMyProfile();
        if (active && res.success && res.data) {
          const s = res.data;
          setHasServerSupplierDoc(true);
          setVerificationStatus(s.verificationStatus || 'pending');
          setCatalogStats(
            res.catalogStats || { totalProducts: 0, activeProducts: 0, totalStockUnits: 0 }
          );
          setSupplierForm({
            businessName: s.businessName || user?.companyName || '',
            businessType: s.businessType || 'wholesaler',
            description: s.description || '',
            categories: Array.isArray(s.categories) ? s.categories.join(', ') : '',
            gstNumber: s.gstNumber || '',
            panNumber: s.panNumber || '',
            dispatchSlaHours: s.dispatchSlaHours ?? 24,
            supportsWhiteLabel: s.supportsWhiteLabel ?? true,
            minOrderValue: s.minOrderValue ?? 0,
            street: s.warehouseAddress?.street || '',
            city: s.warehouseAddress?.city || '',
            state: s.warehouseAddress?.state || '',
            postalCode: s.warehouseAddress?.postalCode || '',
            country: s.warehouseAddress?.country || 'India',
            accountHolderName: s.bankDetails?.accountHolderName || '',
            bankName: s.bankDetails?.bankName || '',
            accountNumber: s.bankDetails?.accountNumber || '',
            ifscCode: s.bankDetails?.ifscCode || '',
            upiId: s.bankDetails?.upiId || '',
          });
          return;
        }
      } catch {
        // Fallback to localStorage draft if offline or not yet onboarded
      }

      if (active && typeof window !== 'undefined') {
        try {
          const localDraft = JSON.parse(
            localStorage.getItem(`droplink_supplier_profile_${user?._id || 'demo'}`) || 'null'
          );
          if (localDraft) setSupplierForm(localDraft);
        } catch {
          // ignore parse error
        }
      }
    }
    loadSupplierDetails();
    return () => {
      active = false;
    };
  }, [user?._id, user?.companyName]);

  const activeAccount = accountForm ?? {
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
  };

  const activeBusiness = supplierForm ?? {
    businessName: user?.companyName || '',
    businessType: 'wholesaler',
    description: '',
    categories: '',
    gstNumber: '',
    panNumber: '',
    dispatchSlaHours: 24,
    supportsWhiteLabel: true,
    minOrderValue: 0,
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    setFeedback({ type: '', text: '' });
    const res = await updateProfile(activeAccount);
    setSavingAccount(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.message || 'Supplier account updated.',
    });
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    setSavingBusiness(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      businessName: activeBusiness.businessName,
      ownerName: activeAccount.name,
      email: user?.email,
      phone: activeAccount.phone,
      businessType: activeBusiness.businessType,
      description: activeBusiness.description,
      categories: activeBusiness.categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      gstNumber: activeBusiness.gstNumber,
      panNumber: activeBusiness.panNumber,
      dispatchSlaHours: Number(activeBusiness.dispatchSlaHours) || 24,
      supportsWhiteLabel: Boolean(activeBusiness.supportsWhiteLabel),
      minOrderValue: Number(activeBusiness.minOrderValue) || 0,
      warehouseAddress: {
        street: activeBusiness.street,
        city: activeBusiness.city,
        state: activeBusiness.state,
        postalCode: activeBusiness.postalCode,
        country: activeBusiness.country || 'India',
      },
      bankDetails: {
        accountHolderName: activeBusiness.accountHolderName,
        bankName: activeBusiness.bankName,
        accountNumber: activeBusiness.accountNumber,
        ifscCode: activeBusiness.ifscCode,
        upiId: activeBusiness.upiId,
      },
    };

    try {
      const res = hasServerSupplierDoc
        ? await supplierService.updateMyProfile(payload)
        : await supplierService.onboard(payload);
      if (res.success) {
        setHasServerSupplierDoc(true);
        if (res.data?.verificationStatus) {
          setVerificationStatus(res.data.verificationStatus);
        }
        await updateProfile({ companyName: activeBusiness.businessName });
        setFeedback({ type: 'success', text: res.message || 'Supplier warehouse profile saved.' });
      }
    } catch {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          `droplink_supplier_profile_${user?._id || 'demo'}`,
          JSON.stringify(activeBusiness)
        );
      }
      await updateProfile({ companyName: activeBusiness.businessName });
      setFeedback({
        type: 'success',
        text: 'Supplier business profile saved locally.',
      });
    } finally {
      setSavingBusiness(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header Banner */}
      <div className="page-header-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-indigo-600 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-indigo-600/30 shrink-0">
              {(user?.name || 'SP').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30">
                  SUPPLIER PROFILE
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded text-[10px] font-bold border uppercase ${
                    verificationStatus === 'verified'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {verificationStatus}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {activeBusiness.businessName || user?.name}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link href="/inventory" className="btn-primary">
              Manage Inventory
            </Link>
            <Link href="/analytics" className="btn-secondary">
              Supplier Analytics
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

      {/* Supplier Snapshot Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Catalog SKUs</span>
          <div className="text-2xl font-black text-white mt-1">{catalogStats.totalProducts}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {catalogStats.activeProducts} active in marketplace
          </p>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Warehouse Units</span>
          <div className="text-2xl font-black text-indigo-400 mt-1">
            {catalogStats.totalStockUnits}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Available inventory across SKUs</p>
        </div>
        <div className="stat-card">
          <span className="text-[10px] uppercase font-bold text-slate-500">Dispatch SLA</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {activeBusiness.dispatchSlaHours}h
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {activeBusiness.supportsWhiteLabel ? 'White-label enabled' : 'Standard packing'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Account Info + Security */}
        <div className="lg:col-span-5 space-y-6">
          <div className="content-card p-6">
            <h2 className="text-base font-bold text-white mb-1">Primary Contact Details</h2>
            <p className="text-[11px] text-slate-400 mb-4">
              Account identity tied to your supplier login.
            </p>
            <form onSubmit={handleSaveAccount} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  required
                  value={activeAccount.name}
                  onChange={(e) => setAccountForm({ ...activeAccount, name: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Registered Email
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="custom-input text-xs opacity-60 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={activeAccount.companyName}
                  onChange={(e) =>
                    setAccountForm({ ...activeAccount, companyName: e.target.value })
                  }
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Business Phone
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={activeAccount.phone}
                  onChange={(e) => setAccountForm({ ...activeAccount, phone: e.target.value })}
                  className="custom-input text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={savingAccount}
                className="btn-primary w-full justify-center py-2.5 text-xs disabled:opacity-50"
              >
                {savingAccount ? 'Saving...' : 'Save Contact Info'}
              </button>
            </form>
          </div>

          <PasswordSecurityCard />
        </div>

        {/* Right: Warehouse, Compliance & Payout Settings */}
        <div className="lg:col-span-7 content-card p-6">
          <h2 className="text-base font-bold text-white mb-1">
            Warehouse, Compliance &amp; Payout Settings
          </h2>
          <p className="text-[11px] text-slate-400 mb-5">
            Synced with the Supplier directory and order fulfillment SLA rules.
          </p>

          <form onSubmit={handleSaveBusiness} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Legal Business Name
                </label>
                <input
                  type="text"
                  required
                  value={activeBusiness.businessName}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, businessName: e.target.value })
                  }
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Business Type
                </label>
                <select
                  value={activeBusiness.businessType}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, businessType: e.target.value })
                  }
                  className="custom-input text-xs"
                >
                  <option value="manufacturer">Manufacturer</option>
                  <option value="wholesaler">Wholesaler</option>
                  <option value="distributor">Distributor</option>
                  <option value="brand">Brand Owner</option>
                  <option value="dropshipper">Dropshipper</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-300 font-semibold block mb-1">
                Supplier Description
              </label>
              <textarea
                rows={2}
                placeholder="Describe manufacturing capacity, product lines, and quality standards..."
                value={activeBusiness.description}
                onChange={(e) =>
                  setSupplierForm({ ...activeBusiness, description: e.target.value })
                }
                className="custom-input text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Categories (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="Electronics, Lifestyle"
                  value={activeBusiness.categories}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, categories: e.target.value })
                  }
                  className="custom-input text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  GST Number
                </label>
                <input
                  type="text"
                  placeholder="27AABCU9603R1ZM"
                  value={activeBusiness.gstNumber}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, gstNumber: e.target.value })
                  }
                  className="custom-input text-xs uppercase"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Dispatch SLA (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={activeBusiness.dispatchSlaHours}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, dispatchSlaHours: e.target.value })
                  }
                  className="custom-input text-xs"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <h3 className="text-xs font-bold text-slate-200 mb-3">Warehouse Address</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Street / Industrial Park"
                  value={activeBusiness.street}
                  onChange={(e) => setSupplierForm({ ...activeBusiness, street: e.target.value })}
                  className="custom-input text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={activeBusiness.city}
                  onChange={(e) => setSupplierForm({ ...activeBusiness, city: e.target.value })}
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={activeBusiness.state}
                  onChange={(e) => setSupplierForm({ ...activeBusiness, state: e.target.value })}
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="Postal / PIN Code"
                  value={activeBusiness.postalCode}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, postalCode: e.target.value })
                  }
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={activeBusiness.country}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, country: e.target.value })
                  }
                  className="custom-input text-xs"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <h3 className="text-xs font-bold text-slate-200 mb-3">
                Settlement &amp; Payout Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Account Holder Name"
                  value={activeBusiness.accountHolderName}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, accountHolderName: e.target.value })
                  }
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={activeBusiness.bankName}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, bankName: e.target.value })
                  }
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={activeBusiness.accountNumber}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, accountNumber: e.target.value })
                  }
                  className="custom-input text-xs"
                />
                <input
                  type="text"
                  placeholder="IFSC Code"
                  value={activeBusiness.ifscCode}
                  onChange={(e) =>
                    setSupplierForm({ ...activeBusiness, ifscCode: e.target.value })
                  }
                  className="custom-input text-xs uppercase"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-300 pt-1">
              <input
                type="checkbox"
                checked={Boolean(activeBusiness.supportsWhiteLabel)}
                onChange={(e) =>
                  setSupplierForm({ ...activeBusiness, supportsWhiteLabel: e.target.checked })
                }
                className="rounded border-slate-700 bg-slate-900 text-indigo-600"
              />
              <span>Support white-label retail packaging for connected stores</span>
            </label>

            <button
              type="submit"
              disabled={savingBusiness}
              className="btn-primary w-full justify-center py-3 text-xs disabled:opacity-50"
            >
              {savingBusiness ? 'Saving Business Profile...' : 'Save Supplier Business Profile'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function SupplierProfilePage() {
  return (
    <ProfileGuard requiredRole="supplier">
      <SupplierProfileContent />
    </ProfileGuard>
  );
}
