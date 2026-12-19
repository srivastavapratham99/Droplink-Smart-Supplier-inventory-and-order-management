'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { orderService, productService } from '@/lib/api';

const STATUS_FILTERS = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const STATUS_CONFIG = {
  Pending: { cls: 'badge-warning', dot: 'bg-amber-400' },
  Processing: { cls: 'badge-blue', dot: 'bg-blue-400' },
  Shipped: { cls: 'badge-info', dot: 'bg-indigo-400' },
  Delivered: { cls: 'badge-success', dot: 'bg-emerald-400' },
  Cancelled: { cls: 'bg-red-500/10 text-red-400 border border-red-500/20', dot: 'bg-red-400' },
};

export default function OrdersPage() {
  const { user, isAuthenticated, isSupplier, isAdmin, isUser, loginAsDemo, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Fulfillment / Ship Modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [carrierInput, setCarrierInput] = useState('BlueDart');
  const [updatingId, setUpdatingId] = useState(null);

  // Create Order Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [orderItems, setOrderItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const showBanner = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev));
    }, 4500);
  };

  const fetchAndSetOrders = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      const params = {};
      if (filterStatus !== 'All') params.status = filterStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await orderService.getOrders(params);
      if (res.success) {
        setOrders(res.data || []);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      showBanner('error', err.message || 'Failed to load orders from server');
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, filterStatus, searchQuery]);

  useEffect(() => {
    let active = true;
    if (authLoading) return;

    (async () => {
      if (!isAuthenticated) {
        if (active) {
          setOrders([]);
          setLoading(false);
        }
        return;
      }
      try {
        const params = {};
        if (filterStatus !== 'All') params.status = filterStatus;
        if (searchQuery.trim()) params.search = searchQuery.trim();

        const res = await orderService.getOrders(params);
        if (active && res.success) {
          setOrders(res.data || []);
          if (res.stats) setStats(res.stats);
        }
      } catch (err) {
        if (active) showBanner('error', err.message || 'Failed to load orders from server');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, filterStatus, searchQuery]);

  const loadCatalogForOrder = useCallback(async (preselectId = '') => {
    setLoadingCatalog(true);
    try {
      const res = await productService.getProducts({ all: 'true', limit: 100 });
      if (res.success && Array.isArray(res.data)) {
        const available = res.data.filter(
          (p) => p.status !== 'discontinued' && p.status !== 'inactive' && (!p.manageStock || p.stock > 0)
        );
        setCatalogProducts(available);

        if (preselectId) {
          const match = available.find((p) => p._id === preselectId);
          if (match) {
            setOrderItems([{ product: match, qty: 1 }]);
            setSelectedProductId(match._id);
            return;
          }
        }
        if (available.length > 0 && !selectedProductId) {
          setSelectedProductId(available[0]._id);
        }
      }
    } catch (err) {
      showBanner('error', 'Could not load product catalog');
    } finally {
      setLoadingCatalog(false);
    }
  }, [selectedProductId]);

  // Support deep-linking from /products/[id] or /my-store via ?productId=...
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthenticated || isSupplier) return;
    const params = new URLSearchParams(window.location.search);
    const productIdParam = params.get('productId');
    if (!productIdParam) return;

    let active = true;
    (async () => {
      await loadCatalogForOrder(productIdParam);
      if (active) setIsCreateOpen(true);
    })();

    return () => {
      active = false;
    };
  }, [isAuthenticated, isSupplier, loadCatalogForOrder]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedOrder(null);
        setIsCreateOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openCreateOrderModal = () => {
    setIsCreateOpen(true);
    loadCatalogForOrder();
  };

  const handleAddProductToOrder = () => {
    const prod = catalogProducts.find((p) => p._id === selectedProductId);
    if (!prod) return;

    setOrderItems((prev) => {
      const existing = prev.find((i) => i.product._id === prod._id);
      if (existing) {
        const maxStock = prod.manageStock ? prod.stock : 999;
        return prev.map((i) =>
          i.product._id === prod._id
            ? { ...i, qty: Math.min(maxStock, i.qty + 1) }
            : i
        );
      }
      return [...prev, { product: prod, qty: 1 }];
    });
  };

  const handleItemQtyChange = (productId, nextQty) => {
    const qtyNum = Math.max(1, Number(nextQty) || 1);
    setOrderItems((prev) =>
      prev.map((i) => {
        if (i.product._id !== productId) return i;
        const maxStock = i.product.manageStock ? i.product.stock : 999;
        return { ...i, qty: Math.min(maxStock, qtyNum) };
      })
    );
  };

  const handleRemoveOrderItem = (productId) => {
    setOrderItems((prev) => prev.filter((i) => i.product._id !== productId));
  };

  const draftOrderTotal = orderItems.reduce(
    (sum, item) => sum + (Number(item.product.basePrice) || 0) * item.qty,
    0
  );

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (orderItems.length === 0) {
      showBanner('error', 'Please add at least one product to the order');
      return;
    }

    setSubmittingOrder(true);
    try {
      const payload = {
        items: orderItems.map((i) => ({ productId: i.product._id, qty: i.qty })),
        customerName,
        customerPhone,
        customerEmail,
        shippingAddress,
        notes: orderNotes,
        retailerStore: user?.storeName || user?.name || 'Direct Store',
      };

      const res = await orderService.createOrder(payload);
      if (res.success) {
        showBanner('success', res.message || 'Order placed successfully!');
        setIsCreateOpen(false);
        setOrderItems([]);
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setShippingAddress('');
        setOrderNotes('');
        fetchAndSetOrders();
      }
    } catch (err) {
      showBanner('error', err.message || 'Failed to place order');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus, tracking = '', carrier = '') => {
    setUpdatingId(orderId);
    try {
      const payload = { status: newStatus };
      if (tracking) payload.trackingNumber = tracking;
      if (carrier) payload.carrier = carrier;

      const res = await orderService.updateOrderStatus(orderId, payload);
      if (res.success) {
        showBanner('success', res.message || `Order updated to ${newStatus}`);
        setSelectedOrder(null);
        setTrackingInput('');
        fetchAndSetOrders();
      }
    } catch (err) {
      showBanner('error', err.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  const canCreateOrder = isAuthenticated && (isUser || isAdmin);
  const canFulfill = isSupplier || isAdmin;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Feedback Banner */}
      {feedback.message && (
        <div
          className={`mb-6 p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between ${feedback.type === 'error'
            ? 'bg-red-500/10 border-red-500/30 text-red-300'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback({ type: '', message: '' })} className="ml-4 opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Auth Notice */}
      {!authLoading && !isAuthenticated && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <span className="text-xl">🔒</span>
            <div>
              <p className="text-xs font-bold">You are currently signed out</p>
              <p className="text-[11px] text-amber-300/80">
                Sign in as a Retailer to place dropship orders, or as a Supplier to fulfill incoming orders.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => loginAsDemo('user')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition"
            >
              Demo Retailer
            </button>
            <button
              onClick={() => loginAsDemo('supplier')}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition"
            >
              Demo Supplier
            </button>
            <Link
              href="/login"
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header-card">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-1">
              {isSupplier
                ? 'Supplier Orders & Fulfillment'
                : isAdmin
                  ? 'Platform Orders & Fulfillment'
                  : 'My Dropshipping Orders'}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isSupplier
                ? 'Incoming customer orders for your catalog SKUs with live stock deduction and tracking dispatch'
                : 'Place direct dropshipping orders and track real-time supplier fulfillment'}
            </p>

            {/* Quick stats row */}
            <div className="flex flex-wrap gap-4 mt-5">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-white">{stats.total}</span>
                <span className="text-xs text-slate-400">Total Orders</span>
              </div>
              <div className="w-px h-8 bg-slate-800 hidden sm:block"></div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-amber-400">{stats.pending}</span>
                <span className="text-xs text-slate-400">Pending</span>
              </div>
              <div className="w-px h-8 bg-slate-800 hidden sm:block"></div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-indigo-400">{stats.shipped}</span>
                <span className="text-xs text-slate-400">In Transit</span>
              </div>
              <div className="w-px h-8 bg-slate-800 hidden sm:block"></div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-emerald-400">
                  ₹{Number(stats.totalRevenue || 0).toLocaleString()}
                </span>
                <span className="text-xs text-slate-400">Active Revenue</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-3">
            {canCreateOrder && (
              <button onClick={openCreateOrderModal} className="btn-primary text-xs">
                <span>+</span> Place New Order
              </button>
            )}

            {/* Status Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`filter-pill ${filterStatus === st ? 'active' : 'inactive'}`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search bar */}
        {isAuthenticated && (
          <div className="mt-5 pt-4 border-t border-slate-800/70 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Order #, Customer Name, Store, or Tracking Number..."
              className="form-input text-xs flex-1"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="btn-secondary text-xs">
                Clear Search
              </button>
            )}
          </div>
        )}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {loading ? (
          <div className="content-card p-14 text-center">
            <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-xs text-slate-400">Loading live orders from database...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="content-card p-14 text-center">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-slate-300 font-semibold text-sm">No orders found</p>
            <p className="text-slate-500 text-xs mt-1 mb-5">
              {isAuthenticated
                ? `No orders under "${filterStatus}" status yet.`
                : 'Sign in to view or place dropshipping orders.'}
            </p>
            {canCreateOrder && (
              <button onClick={openCreateOrderModal} className="btn-primary text-xs">
                + Place Your First Order
              </button>
            )}
          </div>
        ) : (
          orders.map((order) => {
            const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.Pending;
            const placedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })
              : 'Just now';

            return (
              <div
                key={order._id}
                className="content-card p-6 hover:border-slate-600 transition-all duration-200"
              >
                {/* Order Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/60 pb-4 mb-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-extrabold text-white text-base">{order.orderNumber}</span>
                      <span className={`badge ${sc.cls}`}>
                        <span className={`inline-block h-1.5 w-1.5 rounded-full ${sc.dot}`}></span>
                        {order.status}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                        {order.paymentStatus || 'Paid'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Store: <span className="text-indigo-400 font-semibold">{order.retailerStore}</span>
                      <span className="mx-1.5 text-slate-700">•</span>
                      Placed: <span className="text-slate-400">{placedDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="text-right mr-2">
                      <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Order Total</span>
                      <span className="text-lg font-extrabold text-emerald-400">
                        ₹{Number(order.totalAmount || 0).toLocaleString()}
                      </span>
                    </div>

                    {canFulfill && order.status === 'Pending' && (
                      <button
                        disabled={updatingId === order._id}
                        onClick={() => handleUpdateStatus(order._id, 'Processing')}
                        className="btn-secondary text-xs"
                      >
                        Start Processing
                      </button>
                    )}

                    {canFulfill && (order.status === 'Pending' || order.status === 'Processing') && (
                      <button
                        disabled={updatingId === order._id}
                        onClick={() => {
                          setSelectedOrder(order);
                          setTrackingInput(order.trackingNumber || '');
                          setCarrierInput(order.carrier || 'BlueDart');
                        }}
                        className="btn-primary text-xs"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                        Fulfill &amp; Ship
                      </button>
                    )}

                    {canFulfill && order.status === 'Shipped' && (
                      <button
                        disabled={updatingId === order._id}
                        onClick={() => handleUpdateStatus(order._id, 'Delivered')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                      >
                        Mark Delivered
                      </button>
                    )}

                    {((isUser && order.status === 'Pending') ||
                      (canFulfill && (order.status === 'Pending' || order.status === 'Processing'))) && (
                        <button
                          disabled={updatingId === order._id}
                          onClick={() => handleUpdateStatus(order._id, 'Cancelled')}
                          className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-semibold text-xs transition"
                        >
                          Cancel
                        </button>
                      )}
                  </div>
                </div>

                {/* Order Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-500 mb-2 tracking-wider">Items Ordered</p>
                    <div className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center py-2 px-3 bg-slate-800/40 rounded-lg text-slate-300"
                        >
                          <div>
                            <span className="font-medium text-white">{item.name}</span>
                            <span className="text-slate-400"> × {item.qty}</span>
                            {item.sku && (
                              <span className="ml-2 text-[10px] font-mono text-slate-500">({item.sku})</span>
                            )}
                          </div>
                          <span className="font-semibold text-white">
                            ₹{Number(item.subtotal || item.unitPrice * item.qty).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-500 mb-2 tracking-wider">
                      Shipping Destination
                    </p>
                    <div className="bg-slate-800/40 rounded-lg p-3">
                      <p className="text-slate-200 font-semibold">{order.customerName}</p>
                      {order.customerPhone && (
                        <p className="text-slate-400 text-[11px] mt-0.5">📞 {order.customerPhone}</p>
                      )}
                      <p className="text-slate-400 text-[11px] mt-0.5 leading-relaxed">{order.shippingAddress}</p>
                      {order.notes && (
                        <p className="text-slate-400 text-[11px] mt-1.5 italic">Note: {order.notes}</p>
                      )}
                      {order.trackingNumber && (
                        <div className="mt-2 pt-2 border-t border-slate-700/50 flex items-center gap-2 flex-wrap">
                          <span className="text-slate-500 text-[10px]">
                            Tracking ({order.carrier || 'Courier'}):
                          </span>
                          <span className="font-mono text-indigo-400 font-bold text-[11px]">
                            {order.trackingNumber}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Fulfillment Modal */}
      {selectedOrder && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="modal-box">
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="text-base font-bold text-white">Fulfill Order {selectedOrder.orderNumber}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Enter courier and tracking number to mark as shipped and notify the retailer.
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition text-lg ml-4"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-800/40 rounded-xl p-4 mb-5 border border-slate-700/40">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Order Items</p>
              {selectedOrder.items.map((item, i) => (
                <p key={i} className="text-xs text-slate-300">
                  {item.name} × {item.qty}
                </p>
              ))}
              <p className="text-xs text-slate-400 mt-2">
                Ship to: <span className="text-slate-200 font-medium">{selectedOrder.customerName}</span>
              </p>
            </div>

            <div className="space-y-4 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Courier Partner</label>
                <select
                  value={carrierInput}
                  onChange={(e) => setCarrierInput(e.target.value)}
                  className="form-input"
                >
                  <option value="BlueDart">BlueDart Express</option>
                  <option value="Delhivery">Delhivery Surface/Air</option>
                  <option value="DTDC">DTDC Courier</option>
                  <option value="Shiprocket">Shiprocket Priority</option>
                  <option value="FedEx">FedEx International</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Courier Tracking Number</label>
                <input
                  type="text"
                  placeholder="e.g. BLUEDART-9921820"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
              <button onClick={() => setSelectedOrder(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                disabled={updatingId === selectedOrder._id}
                onClick={() =>
                  handleUpdateStatus(
                    selectedOrder._id,
                    'Shipped',
                    trackingInput.trim() || `TRK-${Date.now().toString().slice(-6)}`,
                    carrierInput
                  )
                }
                className="btn-primary"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                Mark as Shipped
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Place New Order Modal */}
      {isCreateOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCreateOpen(false);
          }}
        >
          <div className="modal-box max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="text-base font-bold text-white">Place Dropshipping Order</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Select products from live supplier inventory and enter customer delivery details.
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition text-lg ml-4"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-5">
              {/* Product Picker */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Add Product from Supplier Catalog
                </label>
                {loadingCatalog ? (
                  <p className="text-xs text-slate-400">Loading available products...</p>
                ) : catalogProducts.length === 0 ? (
                  <p className="text-xs text-amber-400">No in-stock products available to order right now.</p>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="form-input text-xs flex-1"
                    >
                      {catalogProducts.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} — ₹{p.basePrice} ({p.manageStock ? `${p.stock} in stock` : 'Unlimited'})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddProductToOrder}
                      className="btn-secondary text-xs whitespace-nowrap"
                    >
                      + Add Item
                    </button>
                  </div>
                )}

                {/* Selected Items List */}
                {orderItems.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {orderItems.map((item) => (
                      <div
                        key={item.product._id}
                        className="flex items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-semibold truncate">{item.product.name}</p>
                          <p className="text-[11px] text-slate-400">
                            ₹{item.product.basePrice} / unit • Stock: {item.product.stock}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={item.product.manageStock ? item.product.stock : 999}
                            value={item.qty}
                            onChange={(e) => handleItemQtyChange(item.product._id, e.target.value)}
                            className="w-16 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white text-center text-xs"
                          />
                          <span className="w-20 text-right font-bold text-emerald-400">
                            ₹{(item.product.basePrice * item.qty).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveOrderItem(item.product._id)}
                            className="text-red-400 hover:text-red-300 px-1.5"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-xs">
                      <span className="text-slate-400 font-semibold">Order Total</span>
                      <span className="text-base font-extrabold text-emerald-400">
                        ₹{draftOrderTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Customer & Shipping Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Customer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Customer Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 9876543210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="form-input text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Shipping Address *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Full delivery address with city, state, and PIN code"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="form-input text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Delivery / Packing Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fragile, include retailer invoice"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="form-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                <button type="button" onClick={() => setIsCreateOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder || orderItems.length === 0}
                  className="btn-primary disabled:opacity-50"
                >
                  {submittingOrder ? 'Placing Order...' : `Submit Order (₹${draftOrderTotal.toLocaleString()})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
