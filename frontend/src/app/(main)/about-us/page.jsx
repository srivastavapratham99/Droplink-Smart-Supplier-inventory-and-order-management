'use client';

import { useState } from 'react';
import Link from 'next/link';

const STATS = [
  { value: '₹1.8Cr+', label: 'Platform GMV Processed', color: 'text-white' },
  { value: '1,240+', label: 'Active Retail Stores', color: 'text-indigo-400' },
  { value: '42+', label: 'Verified Manufacturers', color: 'text-emerald-400' },
  { value: '99.98%', label: 'Inventory Sync Uptime', color: 'text-purple-400' },
];

const PILLARS = [
  {
    title: '60-Second Stock Synchronization',
    description:
      'Every warehouse stock update propagates across connected Shopify, WooCommerce, and marketplace storefronts within seconds—eliminating overselling and backorder disputes.',
    tag: 'Zero Overselling',
    accent: 'indigo',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
  {
    title: '24-Hour White-Label Dispatch SLA',
    description:
      'Verified manufacturers receive structured fulfillment tickets the moment a retail customer checks out, dispatching orders under the retailer’s own brand identity.',
    tag: 'Verified Logistics',
    accent: 'emerald',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
  },
  {
    title: 'Transparent Unit Economics',
    description:
      'Wholesale floor prices, suggested retail markups, and net margin projections are calculated automatically per SKU before a single product is pushed live.',
    tag: 'Margin Clarity',
    accent: 'purple',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

const ROLES = [
  {
    role: 'Wholesale Suppliers',
    badge: 'SUPPLY SIDE',
    accentBorder: 'border-indigo-500/30',
    accentBg: 'bg-indigo-500/10',
    accentText: 'text-indigo-400',
    dotColor: 'bg-indigo-400',
    summary:
      'Turn factory or warehouse stock into an always-on B2B distribution channel without hiring an outbound sales team.',
    capabilities: [
      'Centralized SKU catalog & wholesale tier pricing',
      'Automated fulfillment queue with instant tracking sync',
      'Direct settlement & supplier performance analytics',
    ],
  },
  {
    role: 'E-Commerce Retailers',
    badge: 'DEMAND SIDE',
    accentBorder: 'border-emerald-500/30',
    accentBg: 'bg-emerald-500/10',
    accentText: 'text-emerald-400',
    dotColor: 'bg-emerald-400',
    summary:
      'Expand your storefront catalog with pre-vetted, high-margin products while holding zero dead inventory.',
    capabilities: [
      '1-click product import to My Store with custom markups',
      'Live order tracking from supplier dispatch to delivery',
      'Built-in profit visibility on every active SKU',
    ],
  },
  {
    role: 'Platform Governance',
    badge: 'TRUST & SLA',
    accentBorder: 'border-rose-500/30',
    accentBg: 'bg-rose-500/10',
    accentText: 'text-rose-400',
    dotColor: 'bg-rose-400',
    summary:
      'Strict multi-role isolation, supplier verification workflows, and network-wide health monitoring keep commerce reliable.',
    capabilities: [
      'Credential & warehouse vetting before supplier onboarding',
      'Role-locked accounts preventing unauthorized cross-access',
      'Real-time monitoring of GMV, fulfillment speed & uptime',
    ],
  },
];

const MILESTONES = [
  {
    phase: 'Phase 01',
    title: 'Multi-Role Core Architecture',
    detail:
      'Designed strict role separation for Suppliers, Retailers, and Platform Admins so every stakeholder operates inside a focused, secure workspace.',
  },
  {
    phase: 'Phase 02',
    title: 'Real-Time Inventory Engine',
    detail:
      'Replaced manual CSV spreadsheets with automated stock-level synchronization and low-stock protection across connected storefronts.',
  },
  {
    phase: 'Phase 03',
    title: 'Automated Fulfillment Routing',
    detail:
      'Launched direct order routing with 24-hour dispatch SLAs, white-label packaging rules, and end-to-end shipment visibility.',
  },
  {
    phase: 'Phase 04',
    title: 'Margin & Network Analytics',
    detail:
      'Introduced real-time profit calculators, SKU velocity insights, and network-wide GMV reporting across 1,240+ retail stores.',
  },
];

const FAQS = [
  {
    q: 'How does Droplink verify wholesale suppliers on the network?',
    a: 'Every supplier undergoes an admin review covering warehouse capacity, product quality documentation, wholesale pricing consistency, and commitment to our 24-hour dispatch SLA before their catalog appears in the Marketplace.',
  },
  {
    q: 'Do retailers need to buy inventory upfront?',
    a: 'No. Retailers sync products from the verified Marketplace directly to their store and only trigger wholesale fulfillment when an end customer places an order.',
  },
  {
    q: 'How are account roles separated for security?',
    a: 'Droplink enforces strict role-based accounts (Supplier, Retailer/User, and Administrator). Each workspace exposes only the inventory, orders, and analytics scoped to that verified role.',
  },
  {
    q: 'What happens when a supplier updates stock levels?',
    a: 'Stock updates are reflected immediately in the supplier inventory portal and synchronized across connected retail storefronts to prevent customers from ordering out-of-stock SKUs.',
  },
];

export default function AboutUs() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <main className="min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-14 pb-20 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/80 via-slate-950 to-slate-950">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[320px] bg-indigo-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-12 right-12 w-64 h-64 bg-purple-600/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-6">
            <span className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
            <span>About Droplink Operating Network</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight max-w-4xl mx-auto">
            Building the Backbone of{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              Smart Supplier Commerce
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Droplink connects verified manufacturers and agile online retailers on a single intelligent platform—turning fragmented supply chains into automated, margin-transparent fulfillment.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/marketplace"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              <span>Explore Marketplace</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>

            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-sm transition flex items-center justify-center gap-2"
            >
              <span>Partner With Droplink</span>
            </Link>
          </div>

          {/* Network Metrics Bar */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
            {STATS.map((stat) => (
              <div key={stat.label} className="p-2">
                <div className={`text-2xl sm:text-3xl font-black ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MISSION & CORE PILLARS */}
      <section className="py-16 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Mission Narrative */}
            <div className="lg:col-span-5 page-header-card mb-0">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-2">
                Our Mission
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                Eliminating Friction Between Factory Floor &amp; Checkout
              </h2>
              <p className="mt-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                Traditional dropshipping breaks down when inventory lives in outdated spreadsheets, orders wait days for manual forwarding, and retailers guess their net profit after fees.
              </p>
              <p className="mt-3 text-xs sm:text-sm text-slate-400 leading-relaxed">
                We built Droplink as a unified multi-tenant operating system where manufacturers control their wholesale catalog, retailers scale curated storefronts effortlessly, and every dispatch is backed by real-time telemetry.
              </p>

              <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-lg font-black text-white">24h</div>
                  <div className="text-[11px] text-slate-400">Standard Dispatch SLA</div>
                </div>
                <div>
                  <div className="text-lg font-black text-emerald-400">3 Roles</div>
                  <div className="text-[11px] text-slate-400">Isolated Workspaces</div>
                </div>
              </div>
            </div>

            {/* 3 Operating Pillars */}
            <div className="lg:col-span-7 grid grid-cols-1 gap-4">
              {PILLARS.map((pillar) => {
                const iconStyle =
                  pillar.accent === 'indigo'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : pillar.accent === 'emerald'
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-purple-500/10 border-purple-500/20 text-purple-400';

                const tagStyle =
                  pillar.accent === 'indigo'
                    ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                    : pillar.accent === 'emerald'
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-purple-400 bg-purple-500/10 border-purple-500/20';

                return (
                  <div key={pillar.title} className="stat-card flex items-start gap-4">
                    <div className={`icon-box border ${iconStyle}`}>{pillar.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <h3 className="text-sm sm:text-base font-bold text-white">{pillar.title}</h3>
                        <span className={`glass-badge ${tagStyle}`}>{pillar.tag}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{pillar.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* MULTI-ROLE ECOSYSTEM */}
      <section className="py-16 bg-slate-900/40 border-y border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-1">
              Built For Every Stakeholder
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              One Network, Three Dedicated Portals
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl mx-auto">
              Every account on Droplink operates inside a purpose-built workspace tailored to its responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLES.map((item) => (
              <div
                key={item.role}
                className={`content-card p-6 flex flex-col justify-between border ${item.accentBorder}`}
              >
                <div>
                  <span
                    className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border mb-4 ${item.accentBg} ${item.accentText} ${item.accentBorder}`}
                  >
                    {item.badge}
                  </span>
                  <h3 className="text-lg font-bold text-white mb-2">{item.role}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-5">{item.summary}</p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-slate-800/80">
                  {item.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2.5 text-xs text-slate-300">
                      <span className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${item.dotColor}`} />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM EVOLUTION TIMELINE */}
      <section className="py-16 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">
              Platform Evolution
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              Engineered for Reliability at Scale
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {MILESTONES.map((step) => (
              <div key={step.phase} className="stat-card flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                    {step.phase}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-2 mb-2">{step.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-16 bg-slate-900/30 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-1">
              Common Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              How Droplink Protects Your Operations
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="content-card">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-800/40 transition"
                    aria-expanded={isOpen}
                  >
                    <span className="text-xs sm:text-sm font-bold text-white">{item.q}</span>
                    <svg
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-indigo-400' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-xs text-slate-400 leading-relaxed border-t border-slate-800/60">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="py-16 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="content-card p-8 sm:p-10 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-purple-950/60 border border-indigo-500/20 text-center">
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              Ready to Connect With the Network?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-xl mx-auto">
              Browse verified wholesale catalogs in the marketplace or sign in to manage your supplier inventory and retail orders.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/marketplace"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-600/25"
              >
                Browse Marketplace
              </Link>
              <Link
                href="/login"
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl transition"
              >
                Sign In to Your Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
