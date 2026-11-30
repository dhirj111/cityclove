import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/axios';
import useAuthStore from '../store/authStore';
import { SHOP_CATEGORY_MAP } from '../utils/constants';
import { formatRelativeTime } from '../utils/formatDate';

const ShopPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [messageText, setMessageText] = useState('');
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productUnit, setProductUnit] = useState('');
  const [copied, setCopied] = useState(false);

  const { data: shop, isLoading, error } = useQuery({
    queryKey: ['shop', slug],
    queryFn: async () => {
      const res = await apiClient.get(`/shops/${slug}`);
      return res.data.shop;
    },
    enabled: !!slug,
  });

  const toggleOpenMutation = useMutation({
    mutationFn: (isOpen) => apiClient.patch(`/shops/${slug}`, { isOpen }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop', slug] });
      queryClient.invalidateQueries({ queryKey: ['city-shops'] });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => apiClient.post(`/shops/${slug}/reviews`, payload),
    onSuccess: () => {
      setReviewComment('');
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ['shop', slug] });
      queryClient.invalidateQueries({ queryKey: ['city-shops'] });
    },
  });

  const messageMutation = useMutation({
    mutationFn: (content) => apiClient.post(`/shops/${slug}/messages`, { content }),
    onSuccess: () => {
      setMessageText('');
      queryClient.invalidateQueries({ queryKey: ['shop', slug] });
    },
  });

  const addProductMutation = useMutation({
    mutationFn: (payload) => apiClient.post(`/shops/${slug}/products`, payload),
    onSuccess: () => {
      setProductName('');
      setProductPrice('');
      setProductUnit('');
      queryClient.invalidateQueries({ queryKey: ['shop', slug] });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: (productId) => apiClient.delete(`/shops/${slug}/products/${productId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop', slug] });
    },
  });

  const deleteShopMutation = useMutation({
    mutationFn: () => apiClient.delete(`/shops/${slug}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['city-shops'] });
      queryClient.invalidateQueries({ queryKey: ['userShops'] });
      navigate(`/profile/${user?.username || 'me'}`);
    },
  });

  if (isLoading) {
    return <div className="p-10 text-center text-primary font-semibold animate-pulse">Loading storefront...</div>;
  }

  if (error || !shop) {
    return (
      <div className="p-10 text-center space-y-3">
        <h2 className="text-xl font-bold text-on-surface">Shop not found</h2>
        <p className="text-sm text-on-surface-variant">No shop exists at cityclove.com/shop/{slug}</p>
        <button
          type="button"
          onClick={() => navigate('/feed')}
          className="px-4 py-2 rounded-full bg-primary text-on-primary text-sm font-bold"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  const catMeta = SHOP_CATEGORY_MAP[shop.category] || { icon: 'storefront', label: 'Shop' };
  const isOwner = isAuthenticated && user?._id === shop.owner?._id;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(`https://cityclove.com/shop/${shop.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full pb-12 px-margin-mobile sm:px-0 space-y-5">
      {/* Top Storefront Card */}
      <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-primary/10 text-primary">
                <span className="material-symbols-outlined text-[14px]">{catMeta.icon}</span>
                <span>{catMeta.label}</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                  shop.isOpen ? 'bg-emerald-500/15 text-emerald-700' : 'bg-error-container text-on-error-container'
                }`}
              >
                {shop.isOpen ? 'OPEN NOW' : 'CLOSED'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 tabular-nums">
                <span className="material-symbols-outlined text-[14px]">star</span>
                <span>{shop.ratingAverage || 'New'} ({shop.ratingCount || 0} reviews)</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold text-on-surface">{shop.name}</h1>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-md">
                cityclove.com/shop/{shop.slug}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-2.5 py-1 rounded-md bg-surface-container hover:bg-surface-variant text-on-surface-variant font-semibold inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[13px]">{copied ? 'check' : 'content_copy'}</span>
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {isOwner && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleOpenMutation.mutate(!shop.isOpen)}
                disabled={toggleOpenMutation.isPending}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-outline-variant bg-surface-container hover:bg-surface-variant"
              >
                {shop.isOpen ? 'Mark Closed' : 'Mark Open'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete "${shop.name}" permanently?`)) {
                    deleteShopMutation.mutate();
                  }
                }}
                disabled={deleteShopMutation.isPending}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-error-container text-on-error-container hover:opacity-90 inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">delete</span>
                <span>Delete Store</span>
              </button>
            </div>
          )}
        </div>

        {shop.about && (
          <p className="text-sm text-on-surface leading-relaxed">{shop.about}</p>
        )}

        {/* Services Offered */}
        {shop.servicesOffered?.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
              Services Offered
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {shop.servicesOffered.map((srv, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-container text-on-surface"
                >
                  <span className="material-symbols-outlined text-[13px] text-emerald-600">check</span>
                  <span>{srv}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Store Creator & Default Area + Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-outline-variant/30">
          <Link
            to={`/profile/${shop.owner?.username}`}
            className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors"
          >
            <img
              src={shop.owner?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=seller'}
              alt={shop.owner?.username}
              className="w-11 h-11 rounded-full object-cover border border-outline-variant/40"
            />
            <div>
              <div className="text-[11px] font-bold uppercase text-on-surface-variant">Store Creator</div>
              <div className="text-sm font-bold text-on-surface">
                {shop.owner?.displayName || shop.owner?.username}{' '}
                <span className="text-xs font-normal text-primary">@{shop.owner?.username}</span>
              </div>
              <div className="text-xs text-on-surface-variant">
                Default Area: <span className="font-semibold text-on-surface">{shop.owner?.defaultArea || shop.city}</span>
              </div>
            </div>
          </Link>

          <div className="p-3 rounded-xl bg-surface-container-low space-y-1">
            <div className="text-[11px] font-bold uppercase text-on-surface-variant">Shop Location & Coverage</div>
            <div className="text-xs font-semibold text-on-surface flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-primary">location_on</span>
              <span>
                {shop.location?.address || shop.location?.wardName || shop.city}
                {shop.location?.wardNumber && ` (Ward ${shop.location.wardNumber})`}
              </span>
            </div>
            <div className="text-[11px] font-mono text-on-surface-variant tabular-nums">
              GPS: {shop.location?.lat}, {shop.location?.lng}
            </div>
            <div className="pt-1 flex flex-wrap gap-1">
              {shop.areasCovered?.allAreas ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-700">
                  <span className="material-symbols-outlined text-[12px]">check_circle</span>
                  <span>Serves All Areas in {shop.city}</span>
                </span>
              ) : (
                shop.areasCovered?.wards?.map((w) => (
                  <span
                    key={w.wardNumber}
                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/10 text-primary"
                  >
                    Ward {w.wardNumber} · {w.wardName}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Official Registration Badges */}
        {(shop.registrations?.kiranaVyapariSanghNumber || shop.registrations?.msmeNumber) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {shop.registrations?.kiranaVyapariSanghNumber && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-800 border border-amber-500/30">
                <span className="material-symbols-outlined text-[14px]">badge</span>
                <span>Vyapari Sangh Kirana No: {shop.registrations.kiranaVyapariSanghNumber}</span>
              </span>
            )}
            {shop.registrations?.msmeNumber && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-800 border border-indigo-500/30">
                <span className="material-symbols-outlined text-[14px]">factory</span>
                <span>MSME / Udyam No: {shop.registrations.msmeNumber}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Products Sold Section (Owner can add & delete products) */}
      <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">inventory_2</span>
            <span>Products Sold</span>
          </h2>
          <span className="text-xs font-semibold text-on-surface-variant">
            {shop.products?.length || 0} items
          </span>
        </div>

        {isOwner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!productName.trim()) return;
              addProductMutation.mutate({
                name: productName.trim(),
                price: productPrice.trim(),
                unit: productUnit.trim(),
              });
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-surface-container-low p-3 rounded-xl border border-outline-variant/30"
          >
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Product name (e.g. A2 Gir Cow Milk) *"
              className="sm:col-span-2 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              required
            />
            <input
              type="text"
              value={productPrice}
              onChange={(e) => setProductPrice(e.target.value)}
              placeholder="Price (e.g. ₹80)"
              className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={productUnit}
                onChange={(e) => setProductUnit(e.target.value)}
                placeholder="/L or /kg"
                className="w-full rounded-lg border border-outline-variant bg-surface px-2.5 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!productName.trim() || addProductMutation.isPending}
                className="px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold whitespace-nowrap hover:opacity-90 disabled:opacity-50"
              >
                + Add
              </button>
            </div>
          </form>
        )}

        {!shop.products?.length ? (
          <p className="text-xs text-on-surface-variant py-2">
            {isOwner ? 'Add the products you sell above so customers can see your catalog.' : 'No products listed yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {shop.products.map((prod) => (
              <div
                key={prod._id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-surface-container-low border border-outline-variant/30"
              >
                <div className="min-w-0">
                  <div className="font-bold text-xs text-on-surface truncate">{prod.name}</div>
                  {(prod.price || prod.unit) && (
                    <div className="text-[11px] font-semibold text-primary">
                      {prod.price} {prod.unit}
                    </div>
                  )}
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => deleteProductMutation.mutate(prod._id)}
                    disabled={deleteProductMutation.isPending}
                    className="p-1.5 rounded-lg text-error hover:bg-error-container/50 flex items-center justify-center"
                    title="Delete product"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Two-Column Panels: Reviews & Ratings + Message to Shop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Reviews & Ratings Panel */}
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-amber-600">star</span>
              <span>Reviews & Ratings</span>
            </h2>
            <span className="text-xs font-semibold text-amber-700 tabular-nums">
              {shop.ratingAverage || 0} / 5 ({shop.ratingCount || 0})
            </span>
          </div>

          {isOwner ? (
            <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/30 text-xs text-on-surface-variant flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-primary">storefront</span>
              <div>
                <span className="font-bold text-on-surface">Owner View</span>
                <p className="mt-0.5">Shop owners cannot rate or review their own shop. Customer feedback will appear here.</p>
              </div>
            </div>
          ) : isAuthenticated ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                reviewMutation.mutate({ rating, comment: reviewComment });
              }}
              className="bg-surface-container-low rounded-xl p-3 space-y-2.5 border border-outline-variant/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">Rate this shop:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-lg transition-transform active:scale-90 ${
                        star <= rating ? 'text-amber-500' : 'text-outline-variant'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Write your review about quality, delivery, or service..."
                rows={2}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={reviewMutation.isPending}
                className="w-full py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50"
              >
                {reviewMutation.isPending ? 'Submitting...' : 'Submit Rating & Review'}
              </button>
            </form>
          ) : (
            <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
              Sign in with your profile to rate and write a review.
            </div>
          )}

          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {!shop.reviews?.length ? (
              <p className="text-xs text-on-surface-variant text-center py-4">No reviews yet. Be the first!</p>
            ) : (
              shop.reviews.map((rev) => (
                <div key={rev._id} className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-on-surface">
                      {rev.author?.displayName || rev.author?.username}
                    </span>
                    <span className="text-amber-500 font-bold">{'★'.repeat(rev.rating)}</span>
                  </div>
                  {rev.comment && <p className="text-xs text-on-surface">{rev.comment}</p>}
                  <div className="text-[10px] text-on-surface-variant">{formatRelativeTime(rev.createdAt)}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Message to Shop Panel */}
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-primary">chat</span>
              <span>Message to Shop</span>
            </h2>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {!shop.messages?.length ? (
                <p className="text-xs text-on-surface-variant text-center py-6">
                  No messages yet. Ask about availability, pricing, or delivery.
                </p>
              ) : (
                shop.messages.map((msg) => (
                  <div key={msg._id} className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/20 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-primary">
                        {msg.sender?.displayName || msg.sender?.username}
                      </span>
                      <span className="text-[10px] text-on-surface-variant">{formatRelativeTime(msg.createdAt)}</span>
                    </div>
                    <p className="text-xs text-on-surface">{msg.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {isOwner ? (
            <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/30 text-xs text-on-surface-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-primary">mail</span>
                <div>
                  <span className="font-bold text-on-surface">Owner View</span>
                  <p className="mt-0.5">
                    Customer messages will arrive here and in your Inbox with a <span className="font-bold text-primary">[Business Enquiry]</span> tag.
                  </p>
                </div>
              </div>
              <Link
                to="/messages"
                className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold shrink-0 hover:opacity-90 transition-opacity"
              >
                Open Inbox
              </Link>
            </div>
          ) : isAuthenticated ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!messageText.trim()) return;
                messageMutation.mutate(messageText.trim());
              }}
              className="flex gap-2 pt-2 border-t border-outline-variant/30"
            >
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Send a message to this shop..."
                className="flex-1 rounded-xl border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!messageText.trim() || messageMutation.isPending}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50"
              >
                Send
              </button>
            </form>
          ) : (
            <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
              Sign in with your profile to send a message to this shop.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopPage;
