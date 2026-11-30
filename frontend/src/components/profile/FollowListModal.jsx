// ============================================================
// CityClove — FollowListModal
// Shows followers OR following list for a given user.
// Opened from Profile.jsx when clicking follower/following counts.
// ============================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFollowers, getFollowing, followUser, unfollowUser } from '../../api/userApi';
import useAuthStore from '../../store/authStore';

/**
 * @param {object} props
 * @param {'followers'|'following'} props.mode
 * @param {string} props.userId   — ID of the profile being viewed
 * @param {string} props.username — username label for the modal title
 * @param {function} props.onClose
 */
const FollowListModal = ({ mode, userId, username, onClose }) => {
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  // ── Fetch list ──────────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['followList', userId, mode],
    queryFn: async () => {
      const res = mode === 'followers'
        ? await getFollowers(userId)
        : await getFollowing(userId);
      return res.users; // matches backend → success(res, { users })
    },
    enabled: !!userId,
  });

  const users = data || [];

  // ── Follow / Unfollow toggle ─────────────────────────────────
  // Track optimistic follow state per userId
  const [pendingIds, setPendingIds] = useState(new Set());

  const toggleFollowMutation = useMutation({
    mutationFn: async ({ targetId, isFollowing }) => {
      if (isFollowing) return unfollowUser(targetId);
      return followUser(targetId);
    },
    onMutate: ({ targetId }) => {
      setPendingIds((prev) => new Set([...prev, targetId]));
    },
    onSettled: (_, __, { targetId, targetUsername }) => {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      // Invalidate the profile that was just followed/unfollowed
      queryClient.invalidateQueries({ queryKey: ['profile', targetUsername] });
      queryClient.invalidateQueries({ queryKey: ['followList', userId, mode] });
    },
  });

  // ── Backdrop click ───────────────────────────────────────────
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={handleBackdropClick}
    >
      <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant/30">
          <div>
            <p className="text-label-sm text-outline uppercase tracking-widest font-semibold">
              @{username}
            </p>
            <h2 className="text-headline-md font-headline-md text-on-surface capitalize mt-0.5">
              {mode}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-surface-container-high hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-xl">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-4 py-3">
          {isLoading ? (
            <div className="space-y-3 py-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-12 h-12 rounded-full bg-surface-container-high flex-none" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-surface-container-high rounded-full w-1/2" />
                    <div className="h-3 bg-surface-container-high rounded-full w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16">
              <span className="material-symbols-outlined text-5xl text-outline/40 mb-3 block">
                {mode === 'followers' ? 'group' : 'person_add'}
              </span>
              <p className="text-on-surface-variant text-label-md">
                {mode === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/20">
              {users.map((u) => {
                const isSelf = currentUser?._id === u._id || currentUser?.username === u.username;
                const isPending = pendingIds.has(u._id);
                // We don't have isFollowing per-user in this list response,
                // so we track it from the query cache (profile) — default false.
                const profileCache = queryClient.getQueryData(['profile', u.username]);
                const isAlreadyFollowing = profileCache?.isFollowing ?? false;

                return (
                  <li key={u._id} className="flex items-center gap-3 py-3">
                    <Link
                      to={`/profile/${u.username}`}
                      onClick={onClose}
                      className="flex items-center gap-3 flex-1 min-w-0 group"
                    >
                      <img
                        src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`}
                        alt={u.displayName || u.username}
                        className="w-12 h-12 rounded-full object-cover border-2 border-surface-container-high flex-none group-hover:border-primary transition-colors"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-on-surface text-label-md truncate group-hover:text-primary transition-colors">
                          {u.displayName || u.username}
                        </p>
                        <p className="text-label-sm text-outline truncate">@{u.username}</p>
                        {u.city && (
                          <p className="text-[10px] text-outline/70 mt-0.5">📍 {u.city}</p>
                        )}
                      </div>
                    </Link>

                    {/* Follow / Unfollow button — hidden for self */}
                    {isAuthenticated && !isSelf && (
                      <button
                        disabled={isPending}
                        onClick={() =>
                          toggleFollowMutation.mutate({
                            targetId: u._id,
                            targetUsername: u.username,
                            isFollowing: isAlreadyFollowing,
                          })
                        }
                        className={`flex-none px-4 py-1.5 rounded-full text-label-sm font-bold transition-all disabled:opacity-50 active:scale-95 ${
                          isAlreadyFollowing
                            ? 'border border-outline-variant text-on-surface-variant hover:border-error hover:text-error hover:bg-error/5'
                            : 'bg-primary text-on-primary hover:bg-primary/90 shadow-sm'
                        }`}
                      >
                        {isPending ? '...' : isAlreadyFollowing ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowListModal;
