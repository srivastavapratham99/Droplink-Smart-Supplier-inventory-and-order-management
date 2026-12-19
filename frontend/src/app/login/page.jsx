'use client';

import Link from 'next/link';

const PORTALS = [
  {
    title: 'Wholesale Supplier Portal',
    badge: 'SUPPLIER',
    description:
      'Manage wholesale SKU catalogs, real-time warehouse stock levels, and 24-hour dispatch queues.',
    href: '/supplier/login',
    cta: 'Go to Supplier Sign In',
    borderClass: 'border-indigo-500/30 hover:border-indigo-400/60',
    badgeClass: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
    btnClass: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/25',
  },
  {
    title: 'Retailer / User Hub',
    badge: 'USER / RETAILER',
    description:
      'Sync verified supplier products to your Shopify, WooCommerce, or custom storefront and track orders.',
    href: '/user/login',
    cta: 'Go to Retailer Sign In',
    borderClass: 'border-emerald-500/30 hover:border-emerald-400/60',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25',
  },
  {
    title: 'Administrator Portal',
    badge: 'ADMIN',
    description:
      'Restricted governance workspace for supplier verification, role controls, and network health monitoring.',
    href: '/admin/login',
    cta: 'Go to Admin Sign In',
    borderClass: 'border-rose-500/30 hover:border-rose-400/60',
    badgeClass: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    btnClass: 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/25',
  },
];

export default function LoginPortalSelector() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-14">
      <div className="text-center mb-10">
        <div className="inline-flex h-12 w-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-violet-600 items-center justify-center text-white font-black text-xl mb-4 shadow-lg shadow-indigo-500/30">
          DL
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Choose Your Sign-In Portal
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl mx-auto">
          Droplink keeps Supplier, Retailer/User, and Administrator authentication strictly separated. Select your account portal below to continue.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PORTALS.map((portal) => (
          <div
            key={portal.href}
            className={`content-card p-6 flex flex-col justify-between border transition ${portal.borderClass}`}
          >
            <div>
              <span
                className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border mb-4 ${portal.badgeClass}`}
              >
                {portal.badge}
              </span>
              <h2 className="text-lg font-bold text-white mb-2">{portal.title}</h2>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">{portal.description}</p>
            </div>

            <Link
              href={portal.href}
              className={`w-full py-3 px-4 rounded-xl text-white font-bold text-xs text-center transition shadow-lg ${portal.btnClass}`}
            >
              {portal.cta}
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
}
