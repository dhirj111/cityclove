import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import apiClient from '../api/axios';
import { followUser, unfollowUser } from '../api/userApi';
import PostCard from '../components/feed/PostCard';
import FollowListModal from '../components/profile/FollowListModal';
import ShopRegisterModal from '../components/shop/ShopRegisterModal';
import { formatCount } from '../utils/formatNumber';
import { CITY_COLORS, SHOP_CATEGORIES, SHOP_CATEGORY_MAP } from '../utils/constants';

const Profile = () => {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated, updateUser, logout } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    queryClient.clear();
    navigate('/');
  };

  const isMe = username === 'me' || currentUser?.username === username;
  const targetUsername = isMe ? currentUser?.username : username;

  const [activeTab, setActiveTab] = useState('posts'); // posts, media, liked, shops
  const [followModal, setFollowModal] = useState(null); // null | 'followers' | 'following'
  const [shopModalCategory, setShopModalCategory] = useState(null); // null | categoryId
  const [showShopCreator, setShowShopCreator] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ displayName: '', bio: '', defaultArea: '' });
  const [editError, setEditError] = useState('');

  // Fetch Profile
  const { data: profile, isLoading: isProfileLoading, error: profileError } = useQuery({
    queryKey: ['profile', targetUsername],
    queryFn: async () => {
      const res = await apiClient.get(`/users/${targetUsername}`);
      return res.data.profile;
    },
    enabled: !!targetUsername,
    retry: false,
  });

  // Fetch Posts
  const { data: postsData, isLoading: isPostsLoading } = useQuery({
    queryKey: ['userPosts', profile?._id, activeTab],
    queryFn: async () => {
      const res = await apiClient.get(`/posts/user/${profile._id}`, { params: { type: activeTab } });
      return res.data;
    },
    enabled: !!profile?._id,
  });

  const followMutation = useMutation({
    mutationFn: (isCurrentlyFollowing) =>
      isCurrentlyFollowing ? unfollowUser(profile._id) : followUser(profile._id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile', targetUsername] }),
  });

  // Fetch User's Registered Shops
  const { data: userShops = [] } = useQuery({
    queryKey: ['userShops', profile?._id],
    queryFn: async () => {
      const res = await apiClient.get(`/shops/user/${profile._id}`);
      return res.data.shops || [];
    },
    enabled: !!profile?._id,
  });

  // Toggle Seller Profile Mode (Profile Owner Only)
  const toggleSellerMutation = useMutation({
    mutationFn: (nextSellerState) => apiClient.put('/users', { isSeller: nextSellerState }),
    onSuccess: (res) => {
      updateUser({ isSeller: res.data.user.isSeller });
      queryClient.invalidateQueries({ queryKey: ['profile', targetUsername] });
    },
  });

  // Toggle Shop Open / Closed (Owner Only)
  const toggleShopOpenMutation = useMutation({
    mutationFn: ({ slug, isOpen }) => apiClient.patch(`/shops/${slug}`, { isOpen }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userShops', profile?._id] });
      queryClient.invalidateQueries({ queryKey: ['city-shops'] });
    },
  });

  // Update Profile (Owner Only)
  const editProfileMutation = useMutation({
    mutationFn: (payload) => apiClient.put('/users', payload),
    onSuccess: (res) => {
      const updated = res.data?.user;
      if (updated) {
        updateUser({
          displayName: updated.displayName,
          bio: updated.bio,
          defaultArea: updated.defaultArea,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['profile', targetUsername] });
      setIsEditModalOpen(false);
      setEditError('');
    },
    onError: (err) => {
      setEditError(err.message || err.error || 'Failed to update profile.');
    },
  });

  const openEditModal = () => {
    setEditForm({
      displayName: profile?.displayName || '',
      bio: profile?.bio || '',
      defaultArea: profile?.defaultArea || '',
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  if (!targetUsername) return null; // Wait for redirect if needed
  if (isProfileLoading) return <div className="p-8 text-center text-accent-blue animate-pulse">Loading profile...</div>;
  if (profileError || !profile) return <div className="p-8 text-center text-danger">User not found</div>;

  const cityColor = CITY_COLORS[profile.city] || CITY_COLORS.Indore;

  return (
    <div className="w-full max-w-full overflow-x-hidden pb-10 flex flex-col">
      {/* Cover Banner */}
      <div className="h-24 sm:h-32 w-full bg-gradient-to-br from-light-secondary-container/70 via-light-surface-container-low to-light-primary-container/25 border-b border-light-outline-variant/40" />

      {/* Profile Identity & Actions */}
      <section className="px-gutter-md pb-gutter-md flex flex-col gap-gutter-12">
        {/* Overlapping Avatar + Action Row */}
        <div className="flex flex-col gap-gutter-12">
          <div className="-mt-10 flex items-end justify-between gap-gutter-sm">
            <img
              src={profile.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=anon'}
              alt={profile.username}
              className="w-20 h-20 rounded-full object-cover ring-4 ring-light-surface-container-lowest border border-light-outline-variant/60 bg-light-surface-container-low shrink-0"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {isMe ? (
              <>
                <button
                  type="button"
                  onClick={() => toggleSellerMutation.mutate(!profile.isSeller)}
                  disabled={toggleSellerMutation.isPending}
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-12 rounded-full bg-light-primary text-light-on-primary font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary disabled:opacity-50"
                >
                  <span
                    className="material-symbols-outlined text-title-sm"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    storefront
                  </span>
                  <span>
                    {toggleSellerMutation.isPending
                      ? 'Updating...'
                      : profile.isSeller
                      ? 'Seller Mode ON'
                      : 'Switch to Seller'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center justify-center min-h-[44px] px-gutter-12 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 text-light-on-surface font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:bg-light-surface-container-high active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  Edit Profile
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-12 rounded-full bg-light-error-container/30 border border-light-error/30 text-light-error font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:bg-light-error-container/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error"
                >
                  <span
                    className="material-symbols-outlined text-title-sm"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    logout
                  </span>
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) return navigate('/');
                    navigate(`/messages?user=${profile._id}`);
                  }}
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-12 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 text-light-on-surface font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:bg-light-surface-container-high active:scale-95"
                >
                  <span className="material-symbols-outlined text-title-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                    mail
                  </span>
                  <span>Message</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) return navigate('/');
                    followMutation.mutate(profile.isFollowing);
                  }}
                  disabled={followMutation.isPending}
                  className={`inline-flex items-center justify-center min-h-[44px] px-gutter-md rounded-full font-label text-label-md transition duration-tap-feedback ease-tap-feedback active:scale-95 disabled:opacity-50 ${
                    profile.isFollowing
                      ? 'bg-light-surface-container-low border border-light-outline-variant/70 text-light-on-surface hover:border-light-error hover:text-light-error'
                      : 'bg-light-primary text-light-on-primary hover:opacity-95'
                  }`}
                >
                  {followMutation.isPending ? '...' : profile.isFollowing ? 'Following' : 'Follow'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Name, Handle & Bio */}
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-baseline gap-gutter-sm flex-wrap">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              {profile.displayName || profile.username}
            </h1>
            <span className="font-label text-label-lg text-light-on-surface-variant">
              @{profile.username}
            </span>
            {profile.role === 'publisher' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-label bg-light-secondary-container text-light-on-secondary-container">
                Publisher
              </span>
            )}
            {profile.isSeller && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-label bg-light-secondary-container/70 text-light-on-secondary-container">
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                <span>Verified Seller</span>
              </span>
            )}
          </div>

          {profile.bio && (
            <p className="font-body text-body-md text-light-on-surface text-pretty whitespace-pre-wrap">
              {profile.bio}
            </p>
          )}
        </div>

        {/* Location & Join Metadata */}
        <div className="flex flex-col gap-gutter-xs text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs">
            <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
              <span
                className="material-symbols-outlined text-title-sm text-light-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                location_on
              </span>
              {profile.city}
            </span>
            {profile.defaultArea && (
              <span className="font-label text-label-md text-light-on-surface">
                Active Area: <span className="text-light-primary">{profile.defaultArea}</span>
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
            <span
              className="material-symbols-outlined text-title-sm text-light-on-surface-variant"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              calendar_today
            </span>
            Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        {/* Social & Trust Stats Strip */}
        <div className="flex items-center gap-gutter-md pt-gutter-xs border-t border-light-outline-variant/40">
          <button
            type="button"
            onClick={() => setFollowModal('following')}
            className="flex items-baseline gap-gutter-xs hover:underline text-left active:opacity-70 transition-opacity"
          >
            <span className="font-title text-title-md text-light-on-surface tabular-nums">
              {formatCount(profile.following || 0)}
            </span>
            <span className="font-label text-label-md text-light-on-surface-variant">Following</span>
          </button>
          <button
            type="button"
            onClick={() => setFollowModal('followers')}
            className="flex items-baseline gap-gutter-xs hover:underline text-left active:opacity-70 transition-opacity"
          >
            <span className="font-title text-title-md text-light-on-surface tabular-nums">
              {formatCount(profile.followers || 0)}
            </span>
            <span className="font-label text-label-md text-light-on-surface-variant">Followers</span>
          </button>
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-title text-title-md text-light-primary tabular-nums">
              {profile.trustScore || 50}
            </span>
            <span className="font-label text-label-md text-light-on-surface-variant">Trust Score</span>
          </div>
        </div>
      </section>

      {/* Seller Storefronts Section */}
      {(profile.isSeller || userShops.length > 0) && (
        <section aria-label="Seller Storefronts" className="px-gutter-md pb-gutter-md">
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low/80 border border-light-outline-variant/60 flex flex-col gap-gutter-12">
            {/* Storefronts Header */}
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-title-lg text-light-primary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    storefront
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">Seller Storefronts</h2>
                </div>
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Creator: <span className="text-light-on-surface">@{profile.username}</span> · Default Area:{' '}
                  <span className="text-light-primary">{profile.defaultArea || profile.city}</span>
                </p>
              </div>

              {isMe && profile.isSeller && userShops.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowShopCreator((v) => !v)}
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[36px] px-gutter-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/70 text-light-on-surface font-label text-label-md hover:bg-light-surface-container-high active:scale-95 transition shrink-0"
                >
                  <span className="material-symbols-outlined text-title-sm">
                    {showShopCreator ? 'close' : 'add'}
                  </span>
                  <span>{showShopCreator ? 'Hide' : 'Open New Shop'}</span>
                </button>
              )}
            </div>

            {/* Listed / Owned Shops (Shown first!) */}
            {userShops.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-12">
                {userShops.map((shop) => {
                  const catMeta = SHOP_CATEGORY_MAP[shop.category] || { icon: 'storefront', label: 'Shop' };
                  return (
                    <article
                      key={shop._id}
                      className="p-gutter-12 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/60 flex flex-col justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container/70 text-light-on-secondary-container font-label text-label-md">
                            <span
                              className="material-symbols-outlined text-title-sm"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                              aria-hidden="true"
                            >
                              {catMeta.icon}
                            </span>
                            <span>{catMeta.label}</span>
                          </span>

                          <span
                            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm ${
                              shop.isOpen
                                ? 'bg-light-secondary-container/50 text-light-primary'
                                : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {shop.isOpen ? 'OPEN' : 'CLOSED'}
                          </span>
                        </div>

                        <div className="flex flex-col gap-gutter-xs">
                          <h3 className="font-title text-title-md text-light-on-surface">{shop.name}</h3>
                          <span className="font-label text-label-md text-light-primary truncate">
                            cityclove.com/shop/{shop.slug}
                          </span>
                          <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                            {shop.about}
                          </p>
                        </div>
                      </div>

                      <footer className="pt-gutter-sm border-t border-light-outline-variant/40 flex items-center justify-between gap-gutter-sm">
                        <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface tabular-nums">
                          <span
                            className="material-symbols-outlined text-title-sm text-light-primary"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                            aria-hidden="true"
                          >
                            star
                          </span>
                          {shop.ratingAverage || 'New'} ({shop.ratingCount || 0})
                        </span>

                        <div className="flex items-center gap-gutter-sm">
                          {isMe && (
                            <button
                              type="button"
                              onClick={() => toggleShopOpenMutation.mutate({ slug: shop.slug, isOpen: !shop.isOpen })}
                              className="inline-flex items-center justify-center min-h-[36px] px-gutter-12 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 text-light-on-surface font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:bg-light-surface-container-high active:scale-95"
                            >
                              {shop.isOpen ? 'Close' : 'Reopen'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => navigate(`/shop/${shop.slug}`)}
                            className="inline-flex items-center justify-center min-h-[36px] px-gutter-12 rounded-full bg-light-primary text-light-on-primary font-label text-label-md transition duration-tap-feedback ease-tap-feedback hover:opacity-95 active:scale-95"
                          >
                            Open Shop
                          </button>
                        </div>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}

            {/* 5 Category Register & Open Shop Buttons (Only expanded when user has 0 shops or clicks "Open New Shop") */}
            {isMe && profile.isSeller && (showShopCreator || userShops.length === 0) && (
              <div className="p-gutter-12 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/60 flex flex-col gap-gutter-sm">
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Register &amp; Open a Shop (choose type):
                </p>
                <div className="flex flex-wrap gap-gutter-sm">
                  {SHOP_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setShopModalCategory(cat.id)}
                      className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-12 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 text-light-on-surface font-label text-label-md hover:border-light-primary hover:text-light-primary active:scale-95 transition"
                    >
                      <span className="material-symbols-outlined text-title-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {cat.icon}
                      </span>
                      <span>+ {cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {userShops.length === 0 && !isMe && (
              <p className="font-body text-body-sm text-light-on-surface-variant py-1">No shops listed yet.</p>
            )}
          </div>
        </section>
      )}

      {/* Profile Content Tabs: Posts / Media / Liked */}
      <section aria-label="Profile activity">
        <div
          role="tablist"
          aria-label="Profile sections"
          className={`grid ${isMe ? 'grid-cols-3' : 'grid-cols-2'} border-y border-light-outline-variant/60`}
        >
          {['posts', 'media', 'liked'].map((tab) => {
            if (tab === 'liked' && !isMe) return null;
            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`min-h-[44px] flex items-center justify-center border-b-2 font-label text-label-lg capitalize transition duration-tab-switch ease-tab-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isSelected
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div>
          {isPostsLoading ? (
            <div className="divide-y divide-light-outline-variant/60">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="px-gutter-md py-gutter-md animate-pulse flex flex-col gap-gutter-sm">
                  <div className="h-4 w-36 rounded bg-light-surface-container-low" />
                  <div className="h-16 w-full rounded bg-light-surface-container-low" />
                </div>
              ))}
            </div>
          ) : postsData?.data?.length === 0 ? (
            <div className="px-gutter-md py-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
              <span
                className={`inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container-low ${
                  activeTab === 'liked' ? 'text-light-error' : 'text-light-primary'
                }`}
              >
                <span
                  className="material-symbols-outlined text-headline-md"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  {activeTab === 'media' ? 'photo_library' : activeTab === 'liked' ? 'favorite' : 'edit_note'}
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-md text-light-on-surface">
                  {activeTab === 'media'
                    ? 'No photos shared yet'
                    : activeTab === 'liked'
                    ? 'Liked neighborhood posts'
                    : `Share your first ${profile.city || 'Indore'} update`}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
                  {activeTab === 'media'
                    ? `Photos posted from ${profile.defaultArea || profile.city || 'your city'} will be collected here.`
                    : activeTab === 'liked'
                    ? `Posts you heart across the ${profile.city || 'Indore'} feed will be saved here.`
                    : `Your neighborhood posts and ${profile.defaultArea || profile.city || 'city'} updates will appear here.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              {postsData?.data?.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Follow List Modal */}
      {followModal && profile && (
        <FollowListModal
          mode={followModal}
          userId={profile._id}
          username={profile.username}
          onClose={() => setFollowModal(null)}
        />
      )}

      {/* Register & Open Shop Modal */}
      {shopModalCategory && (
        <ShopRegisterModal
          initialCategory={shopModalCategory}
          city={profile.city || 'Indore'}
          onClose={() => setShopModalCategory(null)}
          onCreated={(createdShop) => navigate(`/shop/${createdShop.slug}`)}
        />
      )}

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-base font-bold text-on-surface">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded-lg bg-error-container text-on-error-container text-xs">
                {editError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                editProfileMutation.mutate(editForm);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Display Name</label>
                <input
                  type="text"
                  maxLength={50}
                  value={editForm.displayName}
                  onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                  placeholder="Your name"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Default Area / Ward</label>
                <input
                  type="text"
                  maxLength={80}
                  value={editForm.defaultArea}
                  onChange={(e) => setEditForm({ ...editForm, defaultArea: e.target.value })}
                  placeholder="e.g. Vijay Nagar, Ward 21"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Bio</label>
                <textarea
                  maxLength={140}
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  placeholder="Tell neighbors about yourself..."
                  className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editProfileMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  {editProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
