// ============================================================
// CityClove — Notifications / Alerts Page (redesigned)
// Matches the CityClove Alerts reference design:
//   • Bento cards with severity-coded styles
//   • Filter chips (All / Critical / Traffic / Community / Social)
//   • Mark all as read button
//
// API alignment (backend notificationService.enrichNotifications):
//   GET /notifications  → { notifications: [...], unreadCount }
//     Each notification has:
//       _id, type, isRead, createdAt, previewText
//       sender: { _id, username, displayName, avatar }   ← field is 'sender' NOT 'actor'
//       post:   { _id }
//
// IMPORTANT FIX: Previous code used notif.actor — backend returns notif.sender
// ============================================================

import React, { useState, useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import { formatRelativeTime } from '../utils/formatDate';

// ── Card style config per notification type ──────────────────
const TYPE_STYLES = {
  breaking_news: {
    wrapperClass: 'bg-error-container/30 border-l-4 border-error',
    iconBg: 'bg-error',
    iconColor: 'text-on-error',
    icon: 'emergency_home',
    label: 'Critical',
  },
  like: {
    wrapperClass: 'bg-surface-container-lowest border border-outline-variant/30 shadow-sm',
    iconBg: 'bg-pink-100',
    iconColor: 'text-pink-600',
    icon: 'favorite',
    label: 'Social',
  },
  comment: {
    wrapperClass: 'bg-surface-container-lowest border border-outline-variant/30 shadow-sm',
    iconBg: 'bg-primary-container/30',
    iconColor: 'text-primary',
    icon: 'chat_bubble',
    label: 'Social',
  },
  follow: {
    wrapperClass: 'bg-surface-container-lowest border border-outline-variant/30 shadow-sm',
    iconBg: 'bg-secondary-container/30',
    iconColor: 'text-secondary',
    icon: 'person_add',
    label: 'Social',
  },
  mention: {
    wrapperClass: 'bg-surface-container-lowest border border-outline-variant/30 shadow-sm',
    iconBg: 'bg-secondary-container/30',
    iconColor: 'text-secondary',
    icon: 'alternate_email',
    label: 'Social',
  },
  room_activity: {
    wrapperClass: 'bg-tertiary-fixed/30 border-l-4 border-tertiary',
    iconBg: 'bg-tertiary',
    iconColor: 'text-on-tertiary',
    icon: 'trending_up',
    label: 'Community',
  },
  system: {
    wrapperClass: 'bg-surface-container-lowest border border-outline-variant/30 shadow-sm',
    iconBg: 'bg-surface-container-high',
    iconColor: 'text-on-surface-variant',
    icon: 'notifications',
    label: 'Community',
  },
};

const FILTER_CHIPS = ['All', 'Critical', 'Social', 'Community'];

const getStyle = (type) => TYPE_STYLES[type] || TYPE_STYLES.system;

const Notifications = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeFilter, setActiveFilter] = useState('All');

  // ── Fetch notifications ──────────────────────────────────────
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: async ({ pageParam = 1 }) => {
      // GET /notifications?page=&limit=   → { notifications, unreadCount, pagination }
      const res = await apiClient.get('/notifications', {
        params: { page: pageParam, limit: 20 },
      });
      return res.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  // ── Mark all read ────────────────────────────────────────────
  const markReadMutation = useMutation({
    mutationFn: () => apiClient.post('/notifications/mark-read'), // POST /notifications/mark-read
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  // Auto mark as read on mount
  React.useEffect(() => {
    markReadMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allNotifications = data?.pages.flatMap((p) => p.notifications) || [];

  // ── Client-side filter by chip ───────────────────────────────
  const notifications = useMemo(() => {
    if (activeFilter === 'All') return allNotifications;
    return allNotifications.filter((n) => {
      const style = getStyle(n.type);
      return style.label === activeFilter;
    });
  }, [allNotifications, activeFilter]);

  // ── Click handler ────────────────────────────────────────────
  const handleClick = (notif) => {
    // backend returns sender, not actor
    if (notif.type === 'follow' && notif.sender) {
      navigate(`/profile/${notif.sender.username}`);
    } else if (notif.post) {
      navigate(`/post/${notif.post._id || notif.post}`);
    }
  };

  // ── Loading state ────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-4 pb-10">
        {/* Header skeleton */}
        <div className="flex items-end justify-between mb-8">
          <div className="space-y-2">
            <div className="h-3 w-24 bg-surface-container-high rounded-full animate-pulse" />
            <div className="h-7 w-36 bg-surface-container-high rounded-full animate-pulse" />
          </div>
          <div className="h-9 w-36 bg-surface-container-high rounded-full animate-pulse" />
        </div>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-surface-container-high animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* ── Page Header ───────────────────────────────────────── */}
      <div className="flex items-end justify-between mb-8">
        <div>
          <span className="text-label-md font-label-md text-primary uppercase tracking-widest font-semibold">
            Live Updates
          </span>
          <h1 className="text-headline-lg-mobile md:text-headline-lg font-headline-lg text-on-surface mt-1">
            City Alerts
          </h1>
        </div>
        <button
          onClick={() => markReadMutation.mutate()}
          disabled={markReadMutation.isPending}
          className="flex items-center gap-2 text-label-md font-label-md text-primary hover:bg-primary/5 px-4 py-2 rounded-full transition-all active:scale-95 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">done_all</span>
          Mark all as read
        </button>
      </div>

      {/* ── Filter Chips ──────────────────────────────────────── */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => setActiveFilter(chip)}
            className={`flex-none px-5 py-2 rounded-full text-label-md font-label-md transition-colors ${
              activeFilter === chip
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-high text-on-surface-variant hover:bg-primary-fixed'
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* ── Notifications Feed ────────────────────────────────── */}
      {notifications.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-5xl text-outline/40 mb-3 block">
            notifications_off
          </span>
          <h3 className="text-headline-md font-headline-md text-on-surface mb-2">
            All caught up!
          </h3>
          <p className="text-on-surface-variant text-label-md">
            {activeFilter === 'All'
              ? "You don't have any notifications right now."
              : `No ${activeFilter.toLowerCase()} alerts at the moment.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif) => {
            const style = getStyle(notif.type);
            const isUnread = !notif.isRead;

            return (
              <div
                key={notif._id}
                onClick={() => handleClick(notif)}
                className={`bento-card rounded-xl flex gap-5 cursor-pointer group relative overflow-hidden transition-all hover:shadow-md ${style.wrapperClass} ${
                  isUnread ? 'ring-1 ring-primary/10' : ''
                } p-6`}
              >
                {/* Background icon watermark for critical/traffic */}
                {(notif.type === 'breaking_news' || notif.type === 'room_activity') && (
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
                    <span className="material-symbols-outlined text-6xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {style.icon}
                    </span>
                  </div>
                )}

                {/* Icon */}
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${style.iconBg} ${style.iconColor}`}
                >
                  {/* Show sender avatar for social notifications */}
                  {notif.sender && ['like', 'comment', 'follow', 'mention'].includes(notif.type) ? (
                    <img
                      src={
                        notif.sender.avatar ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${notif.sender.username}`
                      }
                      alt={notif.sender.displayName}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="material-symbols-outlined"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      {style.icon}
                    </span>
                  )}
                </div>

                {/* Body */}
                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <h3 className="font-headline-md text-body-md font-semibold text-on-surface leading-snug">
                      {notif.sender && (
                        <span className="font-bold mr-1">
                          {notif.sender.displayName || `@${notif.sender.username}`}
                        </span>
                      )}
                      {notif.message || notif.previewText || 'New notification'}
                    </h3>
                    <span className="text-label-sm text-on-surface-variant/70 flex-none whitespace-nowrap">
                      {formatRelativeTime(notif.createdAt)}
                    </span>
                  </div>

                  {notif.previewText && notif.message && (
                    <p className="text-label-md text-on-surface-variant mb-3 leading-relaxed line-clamp-2">
                      {notif.previewText}
                    </p>
                  )}

                  {/* Unread dot */}
                  {isUnread && (
                    <span className="inline-block w-2 h-2 rounded-full bg-primary mt-1" />
                  )}
                </div>
              </div>
            );
          })}

          {/* Load more */}
          {hasNextPage && (
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="w-full py-4 text-label-md font-semibold text-primary hover:text-on-primary hover:bg-primary transition-colors rounded-xl"
            >
              {isFetchingNextPage ? 'Loading more...' : 'Load older alerts'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Notifications;
