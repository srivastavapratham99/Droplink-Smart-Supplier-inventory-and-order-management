'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { productService, getImageUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import StarRating from '@/components/StarRating';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export default function ProductDetailPage({ params }) {
  const resolvedParams = use(params);
  const productId = resolvedParams.id;
  const { user, isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImg, setSelectedImg] = useState(0);
  const [cartQty, setCartQty] = useState(1);

  // Rating / review form state (null = follow existing review until user edits)
  const [ratingInput, setRatingInput] = useState(null);
  const [commentInput, setCommentInput] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    async function fetchDetail() {
      setLoading(true);
      try {
        const res = await productService.getProductByIdOrSlug(productId);
        if (res.success && res.data) {
          setProduct(res.data);
        } else {
          setProduct(null);
        }
      } catch (err) {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [productId]);

  // Pre-fill user's existing review if they already rated this product
  const currentUserId = (user?._id || user?.id || '').toString();
  const reviewsList = Array.isArray(product?.reviews) ? product.reviews : [];
  const existingUserReview = currentUserId
    ? reviewsList.find((r) => (r.user?._id || r.user || '').toString() === currentUserId)
    : null;

  const activeRating = ratingInput ?? existingUserReview?.rating ?? 5;
  const activeComment = commentInput ?? existingUserReview?.comment ?? '';

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    if (!activeRating || activeRating < 1 || activeRating > 5) {
      setReviewError('Please select a rating between 1 and 5 stars.');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await productService.rateProduct(product._id, activeRating, activeComment);
      if (res.success && res.data) {
        setProduct((prev) => ({
          ...prev,
          rating: res.data.rating,
          reviews: res.data.reviews,
        }));
        setRatingInput(null);
        setCommentInput(null);
        setReviewSuccess(res.message || 'Rating saved successfully!');
      }
    } catch (err) {
      setReviewError(err.message || 'Could not submit rating.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteRating = async () => {
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const res = await productService.deleteReview(product._id);
      if (res.success && res.data) {
        setProduct((prev) => ({
          ...prev,
          rating: res.data.rating,
          reviews: res.data.reviews,
        }));
        setRatingInput(null);
        setCommentInput(null);
        setReviewSuccess('Your rating has been removed.');
      }
    } catch (err) {
      setReviewError(err.message || 'Could not remove rating.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-400 text-sm">
        Loading product information...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-400">
        <p>Product not found.</p>
        <Link href="/marketplace" className="text-indigo-400 font-semibold text-xs mt-4 inline-block">
          ← Back to Marketplace
        </Link>
      </div>
    );
  }

  const profit = product.basePrice - (product.costPrice || 0);
  const avgRating = Number(product.rating?.average || 0);
  const ratingCount = Number(product.rating?.count || reviewsList.length || 0);
  const isProductOwnerSupplier =
    user?.role === 'supplier' &&
    product.supplier &&
    (product.supplier._id || product.supplier).toString() === currentUserId;

  const sortedReviews = [...reviewsList].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center space-x-2 text-xs text-slate-400">
        <Link href="/marketplace" className="hover:text-white transition">Marketplace</Link>
        <span>/</span>
        <span className="text-slate-300 font-medium">{product.category}</span>
        <span>/</span>
        <span className="text-white font-semibold line-clamp-1">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Images */}
        <div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden h-96 relative shadow-xl">
            {product.images && product.images[selectedImg]?.url ? (
              <img
                src={getImageUrl(product.images[selectedImg].url)}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">No Image Available</div>
            )}
          </div>

          {product.images && product.images.length > 1 && (
            <div className="flex space-x-3 mt-4">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImg(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition ${
                    selectedImg === idx ? 'border-indigo-500' : 'border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={getImageUrl(img.url)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span className="px-2.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold border border-indigo-500/20">
                {product.brand || 'Brand Direct'}
              </span>
              <span className="text-xs text-slate-400 font-mono">SKU: {product.sku || 'N/A'}</span>
            </div>

            <h1 className="text-2xl font-bold text-white mb-2 leading-snug">{product.name}</h1>

            {/* Rating Summary Pill */}
            <a
              href="#reviews"
              className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/30 transition"
            >
              <StarRating value={avgRating} size="sm" />
              <span className="text-xs font-bold text-white">
                {ratingCount > 0 ? avgRating.toFixed(1) : 'No ratings yet'}
              </span>
              <span className="text-[11px] text-slate-400">
                ({ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'})
              </span>
            </a>

            <div className="flex items-baseline space-x-3 mb-6">
              <span className="text-3xl font-extrabold text-indigo-400">₹{product.basePrice}</span>
              {product.compareAtPrice && (
                <span className="text-sm text-slate-500 line-through">₹{product.compareAtPrice}</span>
              )}
              {product.costPrice > 0 && (
                <span className="ml-auto text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-xl font-semibold">
                  Retailer Margin: +₹{profit}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-6 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
              {product.description}
            </p>

            {/* Inventory Status Card */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Stock Availability</span>
                <span className={`text-base font-bold ${product.stock > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {product.stock > 0 ? `${product.stock} Units Ready` : 'Out of Stock'}
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Shipping SLA</span>
                <span className="text-base font-bold text-white">
                  {product.freeShipping ? 'Free Express (24h Dispatch)' : 'Standard Shipping'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl bg-slate-900 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setCartQty((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-sm font-bold text-slate-300 hover:text-white"
                >
                  −
                </button>
                <span className="px-3 py-2.5 text-xs font-bold text-white min-w-[2.25rem] text-center">
                  {cartQty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCartQty((q) =>
                      product.stock > 0 ? Math.min(product.stock, q + 1) : q + 1
                    )
                  }
                  className="px-3.5 py-2.5 text-sm font-bold text-slate-300 hover:text-white"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => addItem(product, cartQty)}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-600/30 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {product.stock === 0 ? 'Out of Stock' : `Add ${cartQty} to Cart`}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => alert('Product synced to your dropship store!')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition"
              >
                Push to Shopify / WooCommerce
              </button>
              <Link
                href="/cart"
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition text-center block"
              >
                View Order Cart
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* RATINGS & REVIEWS SECTION */}
      <section id="reviews" className="mt-12 pt-10 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block mb-1">
              Product Feedback
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Ratings &amp; Reviews
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Verified retailers and users can rate product quality, margin reliability, and fulfillment speed.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Summary + Rate Form */}
          <div className="lg:col-span-5 space-y-6">
            {/* Aggregate Score & Distribution */}
            <div className="content-card p-6">
              <div className="flex items-center gap-4 pb-5 border-b border-slate-800">
                <div className="text-center pr-4 border-r border-slate-800">
                  <div className="text-4xl font-black text-white">
                    {ratingCount > 0 ? avgRating.toFixed(1) : '0.0'}
                  </div>
                  <div className="mt-1">
                    <StarRating value={avgRating} size="sm" />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'}
                  </div>
                </div>

                <div className="flex-1 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const countForStar = reviewsList.filter((r) => Math.round(r.rating) === star).length;
                    const pct = ratingCount > 0 ? Math.round((countForStar / ratingCount) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-[11px]">
                        <span className="text-slate-400 w-7">{star} ★</span>
                        <div className="flex-1 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-slate-500 w-7 text-right">{countForStar}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rate This Product Form */}
              <div className="pt-5">
                <h3 className="text-sm font-bold text-white mb-1">
                  {existingUserReview ? 'Update Your Rating' : 'Rate This Product'}
                </h3>
                <p className="text-[11px] text-slate-400 mb-4">
                  Share your experience with this SKU to help other retailers.
                </p>

                {!isAuthenticated ? (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <p className="text-xs text-slate-300 mb-3">
                      Sign in with your User / Retailer account to submit a rating.
                    </p>
                    <Link
                      href="/user/login"
                      className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                    >
                      Sign In to Rate
                    </Link>
                  </div>
                ) : isProductOwnerSupplier ? (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
                    You cannot rate your own listed product.
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRating} className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-300 font-semibold block mb-2">
                        Your Star Rating
                      </label>
                      <div className="flex items-center gap-3">
                        <StarRating
                          value={activeRating}
                          interactive
                          size="lg"
                          onChange={(val) => setRatingInput(val)}
                        />
                        <span className="text-xs font-bold text-amber-400">
                          {activeRating}/5 · {RATING_LABELS[activeRating]}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-300 font-semibold block mb-1.5">
                        Review Comment (Optional)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        placeholder="Comment on build quality, packaging, or delivery speed..."
                        value={activeComment}
                        onChange={(e) => setCommentInput(e.target.value)}
                        className="custom-input text-xs resize-none"
                      />
                    </div>

                    {reviewError && (
                      <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                        {reviewError}
                      </div>
                    )}
                    {reviewSuccess && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                        {reviewSuccess}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="btn-primary flex-1 justify-center py-2.5 text-xs disabled:opacity-50"
                      >
                        {submittingReview
                          ? 'Saving...'
                          : existingUserReview
                          ? 'Update Rating'
                          : 'Submit Rating'}
                      </button>

                      {existingUserReview && (
                        <button
                          type="button"
                          onClick={handleDeleteRating}
                          disabled={submittingReview}
                          className="px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold transition disabled:opacity-50"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Right: Submitted Reviews List */}
          <div className="lg:col-span-7 space-y-3">
            {sortedReviews.length === 0 ? (
              <div className="content-card p-10 text-center">
                <p className="text-sm font-bold text-slate-300 mb-1">No ratings yet</p>
                <p className="text-xs text-slate-500">
                  Be the first user to rate &ldquo;{product.name}&rdquo;.
                </p>
              </div>
            ) : (
              sortedReviews.map((review) => {
                const isOwn =
                  currentUserId &&
                  (review.user?._id || review.user || '').toString() === currentUserId;
                return (
                  <div key={review._id} className="content-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-bold text-xs flex items-center justify-center">
                          {(review.userName || 'U').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{review.userName}</span>
                            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {review.userRole === 'retailer' ? 'USER' : (review.userRole || 'USER').toUpperCase()}
                            </span>
                            {isOwn && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                Your Rating
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500">
                            {review.updatedAt || review.createdAt
                              ? new Date(review.updatedAt || review.createdAt).toLocaleDateString()
                              : 'Verified User'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <StarRating value={review.rating} size="sm" />
                        <span className="text-xs font-bold text-amber-400 ml-1">
                          {review.rating}.0
                        </span>
                      </div>
                    </div>

                    {review.comment && (
                      <p className="text-xs text-slate-300 leading-relaxed mt-2 pl-10">
                        {review.comment}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
