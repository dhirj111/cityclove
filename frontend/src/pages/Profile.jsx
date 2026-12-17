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
    <div className="w-full max-w-full overflow-x-hidden pb-10">
      
      {/* Profile Header */}
      <div className="relative mb-6">
        {/* Cover Photo / Gradient Banner */}
        <div 
          className="h-28 sm:h-44 w-full sm:rounded-xl border-b sm:border border-outline-variant/40 object-cover"
          style={{ background: `linear-gradient(135deg, ${cityColor}30 0%, #e2e8f0 100%)` }}
        />
        
        <div className="px-4 sm:px-6 relative">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 -mt-12 sm:-mt-16 mb-4">
            <img 
              src={profile.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=anon'} 
              alt={profile.username}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-surface bg-surface-container object-cover shadow-md shrink-0"
            />
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {isMe ? (
                <>
                  <button
                    type="button"
                    onClick={() => toggleSellerMutation.mutate(!profile.isSeller)}
                    disabled={toggleSellerMutation.isPending}
                    className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all border ${
                      profile.isSeller
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-primary text-on-primary border-primary hover:opacity-90'
                    }`}
                  >
                    {toggleSellerMutation.isPending ? (
                      'Updating...'
                    ) : profile.isSeller ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]">storefront</span>
                        <span>Seller Mode ON</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]">storefront</span>
                        <span>Switch to Seller</span>
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="px-4 py-1.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3.5 py-1.5 rounded-lg border border-error/30 bg-error-container/40 text-error text-sm font-semibold hover:bg-error-container transition-colors inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">logout</span>
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthenticated) return navigate('/');
                      navigate(`/messages?user=${profile._id}`);
                    }}
                    className="px-4 py-1.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-sm">mail</span>
                    <span>Message</span>
                  </button>
                  <button 
                    onClick={() => {
                      if (!isAuthenticated) return navigate('/');
                      followMutation.mutate(profile.isFollowing);
                    }}
                    disabled={followMutation.isPending}
                    className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
                      profile.isFollowing 
                        ? 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-error hover:text-error hover:bg-error-container/30' 
                        : 'bg-primary text-on-primary hover:opacity-95'
                    }`}
                  >
                    {followMutation.isPending ? '...' : profile.isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex flex-col">
              <h1 className="text-2xl font-bold text-on-surface leading-tight flex flex-wrap items-center gap-2">
                {profile.displayName || profile.username}
                {profile.role === 'publisher' && (
                  <span className="badge-publisher mt-1">Publisher</span>
                )}
                {profile.isSeller && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    <span>Verified Seller</span>
                  </span>
                )}
              </h1>
              <span className="text-on-surface-variant text-sm font-medium">@{profile.username}</span>
            </div>

            {profile.bio && (
              <p className="mt-3 text-on-surface text-sm whitespace-pre-wrap max-w-2xl leading-relaxed">
                {profile.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" style={{ color: cityColor }}>location_on</span>
                <span>{profile.city}</span>
                {profile.defaultArea && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-surface-container text-on-surface">
                    Active Area: {profile.defaultArea}
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">calendar_month</span>
                <span>Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </span>
            </div>

            <div className="flex gap-4 mt-4 text-sm font-medium">
              <button
                onClick={() => setFollowModal('following')}
                className="hover:underline text-left active:opacity-70 transition-opacity"
              >
                <span className="text-on-surface font-bold">{formatCount(profile.following || 0)}</span>{' '}
                <span className="text-on-surface-variant">Following</span>
              </button>
              <button
                onClick={() => setFollowModal('followers')}
                className="hover:underline text-left active:opacity-70 transition-opacity"
              >
                <span className="text-on-surface font-bold">{formatCount(profile.followers || 0)}</span>{' '}
                <span className="text-on-surface-variant">Followers</span>
              </button>
              <div>
                <span className="text-on-surface font-bold">{profile.trustScore || 50}</span>{' '}
                <span className="text-on-surface-variant">Trust Score</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Seller Profile & Shop Registration Section */}
      {(profile.isSeller || userShops.length > 0) && (
        <div className="mx-4 sm:mx-0 mb-6 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">storefront</span>
                <span>Seller Storefronts</span>
              </h2>
              <p className="text-xs text-on-surface-variant">
                Creator: <span className="font-semibold text-on-surface">@{profile.username}</span> · Default Area:{' '}
                <span className="font-semibold text-primary">{profile.defaultArea || profile.city}</span>
              </p>
            </div>

            {isMe && profile.isSeller && userShops.length > 0 && (
              <button
                type="button"
                onClick={() => setShowShopCreator((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container text-on-surface inline-flex items-center gap-1 transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">
                  {showShopCreator ? 'close' : 'add'}
                </span>
                <span>{showShopCreator ? 'Hide' : 'Open New Shop'}</span>
              </button>
            )}
          </div>

          {/* Listed / Owned Shops (Shown first!) */}
          {userShops.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {userShops.map((shop) => {
                const catMeta = SHOP_CATEGORY_MAP[shop.category] || { icon: 'storefront', label: 'Shop' };
                return (
                  <div
                    key={shop._id}
                    className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/10 text-primary">
                          <span className="material-symbols-outlined text-[13px]">{catMeta.icon}</span>
                          <span>{catMeta.label}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            shop.isOpen ? 'bg-emerald-500/15 text-emerald-700' : 'bg-error-container text-on-error-container'
                          }`}
                        >
                          {shop.isOpen ? 'OPEN' : 'CLOSED'}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-on-surface mt-2">{shop.name}</h3>
                      <p className="text-[11px] font-mono text-primary truncate">
                        cityclove.com/shop/{shop.slug}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{shop.about}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20 text-xs">
                      <span className="font-semibold text-on-surface-variant inline-flex items-center gap-1 tabular-nums">
                        <span className="material-symbols-outlined text-[14px] text-amber-600">star</span>
                        <span>{shop.ratingAverage || 'New'} ({shop.ratingCount || 0})</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isMe && (
                          <button
                            type="button"
                            onClick={() => toggleShopOpenMutation.mutate({ slug: shop.slug, isOpen: !shop.isOpen })}
                            className="px-2.5 py-1 rounded-lg bg-surface border border-outline-variant text-[11px] font-semibold hover:bg-surface-variant"
                          >
                            {shop.isOpen ? 'Close' : 'Reopen'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/shop/${shop.slug}`)}
                          className="px-3 py-1 rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:opacity-90"
                        >
                          Open Shop
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 5 Category Register & Open Shop Buttons (Only expanded when user has 0 shops or clicks "Open New Shop") */}
          {isMe && profile.isSeller && (showShopCreator || userShops.length === 0) && (
            <div className="bg-surface-container-low rounded-xl p-3 border border-outline-variant/30">
              <p className="text-xs font-bold text-on-surface-variant mb-2">
                Register & Open a Shop (choose type):
              </p>
              <div className="flex flex-wrap gap-2">
                {SHOP_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setShopModalCategory(cat.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-container-lowest text-on-surface border border-outline-variant/60 hover:border-primary hover:text-primary transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
                    <span>+ {cat.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {userShops.length === 0 && !isMe && (
            <p className="text-xs text-on-surface-variant py-2">No shops listed yet.</p>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-outline-variant/40 mb-4 px-2">
        {['posts', 'media', 'liked'].map(tab => {
          if (tab === 'liked' && !isMe) return null; // Only show liked tab to self
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 text-sm font-bold capitalize relative transition-colors ${
                activeTab === tab ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-accent-blue rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Feed */}
      <div className="mt-4">
        {isPostsLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-48 w-full" />)}
          </div>
        ) : postsData?.data?.length === 0 ? (
          <div className="text-center py-16">
            <h3 className="text-lg font-bold text-on-surface mb-2">No {activeTab} yet</h3>
            <p className="text-sm text-on-surface-variant">When {isMe ? 'you' : `@${profile.username}`} {activeTab === 'posts' ? 'post' : activeTab === 'liked' ? 'like' : 'upload'} something, it will show up here.</p>
          </div>
        ) : (
          <div className="space-y-0">
            {postsData?.data?.map(post => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
        )}
      </div>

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
