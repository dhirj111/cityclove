import React, { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';
import apiClient from '../api/axios';
import PostCard from '../components/feed/PostCard';
import CityMapFeed from '../components/map/CityMapFeed';
import { getSocket } from '../api/socket';

const fetchFeed = async ({ pageParam = 1, city, tab }) => {
  const res = await apiClient.get(`/posts/feed/${city}`, {
    params: { page: pageParam, limit: 10, tab },
  });
  return res;
};

const TABS = [
  { id: 'latest', label: 'Latest' },
  { id: 'trending', label: 'Trending' },
  { id: 'hot', label: 'Hot' },
];

const Feed = () => {
  const { activeCity, activeFeedTab, setFeedTab } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const [viewMode, setViewMode] = useState('feed'); // 'feed' | 'map'

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['feed', activeCity, activeFeedTab],
    queryFn: ({ pageParam }) => fetchFeed({ pageParam, city: activeCity, tab: activeFeedTab }),
    getNextPageParam: (lastPage) => (lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined),
    enabled: !!activeCity,
  });

  // Socket for real-time post injection
  useEffect(() => {
    if (!activeCity) return;
    const socket = getSocket();

    const handleNewPost = () => {
      if (activeFeedTab === 'latest') {
        refetch();
      }
    };

    socket.on('feed:newPosts', handleNewPost);
    return () => {
      socket.off('feed:newPosts', handleNewPost);
    };
  }, [activeCity, activeFeedTab, refetch]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop >= document.documentElement.offsetHeight - 500) {
        if (hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (!activeCity) {
    return <div className="p-8 text-center text-light-on-surface-variant">Select a city to view feed</div>;
  }

  const posts = data?.pages.flatMap((page) => page.data) || [];

  return (
    <div className="w-full flex flex-col">
      {/* Feed Sort Tabs + Map Feed Control Row */}
      <nav className="sticky top-[61px] z-30 bg-light-surface-container-lowest/90 backdrop-blur-xl border-b border-light-outline-variant/60 flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-12">
        <div className="flex-1 min-w-0">
          {viewMode === 'feed' ? (
            <div
              role="tablist"
              aria-label="Feed sort"
              className="inline-flex items-center p-gutter-xs rounded-full bg-light-surface-container-low gap-gutter-xs"
            >
              {TABS.map((tab) => {
                const isSelected = activeFeedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => setFeedTab(tab.id)}
                    className={`min-h-[36px] px-gutter-12 rounded-full font-label text-label-md whitespace-nowrap transition duration-tab-switch ease-tab-switch active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="inline-flex items-center gap-gutter-sm min-h-[36px] px-gutter-12 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-lg whitespace-nowrap">
              <span className="material-symbols-outlined text-title-md text-light-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                satellite_alt
              </span>
              <span>{activeCity} Live Map</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'feed' ? 'map' : 'feed'))}
          className={`inline-flex items-center justify-center gap-gutter-xs min-h-[42px] px-gutter-12 rounded-full font-label text-label-md shrink-0 transition duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
            viewMode === 'map'
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container-high'
          }`}
        >
          <span
            className={`material-symbols-outlined text-title-md ${viewMode === 'map' ? 'text-light-on-primary' : 'text-light-primary'}`}
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            {viewMode === 'map' ? 'dynamic_feed' : 'explore'}
          </span>
          <span>{viewMode === 'map' ? 'List Feed' : 'Map Feed'}</span>
        </button>
      </nav>

      {viewMode === 'map' ? (
        <div className="w-full md:w-[calc(100vw-48px)] md:max-w-7xl md:relative md:left-1/2 md:-translate-x-1/2 pb-2 z-20">
          <CityMapFeed />
        </div>
      ) : (
        <div className="flex flex-col">
          {status === 'pending' ? (
            <div className="divide-y divide-light-outline-variant/60">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="px-gutter-md py-gutter-md animate-pulse flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <div className="w-10 h-10 rounded-full bg-light-surface-container-low" />
                    <div className="h-4 w-36 rounded bg-light-surface-container-low" />
                  </div>
                  <div className="h-16 w-full rounded bg-light-surface-container-low" />
                </div>
              ))}
            </div>
          ) : status === 'error' ? (
            <div className="m-gutter-md p-gutter-md text-light-error text-center bg-light-error-container/30 rounded-md font-label text-label-lg">
              Failed to load feed
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20 px-gutter-md">
              <span className="material-symbols-outlined text-5xl mb-3 text-light-on-surface-variant/50">eco</span>
              <h3 className="font-headline text-headline-md text-light-on-surface mb-2">It's quiet here</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {isAuthenticated
                  ? `Be the first to post something in ${activeCity}.`
                  : `Sign in to post updates in ${activeCity}.`}
              </p>
            </div>
          ) : (
            posts.map((post) => <PostCard key={post._id} post={post} />)
          )}

          {isFetchingNextPage && (
            <div className="py-6 flex justify-center text-light-primary">
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {!hasNextPage && posts.length > 0 && (
            <div className="py-8 text-center text-light-on-surface-variant font-label text-label-md">
              You've reached the bottom of the stream
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Feed;
