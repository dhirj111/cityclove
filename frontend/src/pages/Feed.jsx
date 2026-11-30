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
  const { user } = useAuthStore();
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
    getNextPageParam: (lastPage) => lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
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
    return <div className="p-8 text-center text-on-surface-variant">Select a city to view feed</div>;
  }

  const posts = data?.pages.flatMap((page) => page.data) || [];

  return (
    <div className="w-full flex flex-col">
      {/* Category Tabs & Dedicated Feed / Map Feed Toggle */}
      <nav className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar px-margin-mobile py-4 sticky top-[72px] z-30 bg-surface/80 backdrop-blur-md -mx-4 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2">
          {viewMode === 'feed' && TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFeedTab(tab.id)}
              className={`px-5 py-2 rounded-full font-label-md text-label-md whitespace-nowrap transition-transform duration-150 active:scale-95 ${
                activeFeedTab === tab.id
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-variant/50 transition-colors'
              }`}
            >
              {tab.label}
            </button>
          ))}
          {viewMode === 'map' && (
            <span className="px-3 py-1.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md font-bold flex items-center gap-1.5 whitespace-nowrap">
              <span className="material-symbols-outlined text-[18px] text-primary">satellite_alt</span>
              {activeCity} Live Map
            </span>
          )}
        </div>

        {/* Dedicated Feed <-> Map Feed Switcher */}
        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'feed' ? 'map' : 'feed'))}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-label-md text-label-md font-bold whitespace-nowrap transition-all duration-150 active:scale-95 shadow-sm border ${
            viewMode === 'map'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-container-lowest text-primary border-outline-variant/50 hover:bg-primary/10'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {viewMode === 'map' ? 'dynamic_feed' : 'map'}
          </span>
          <span>{viewMode === 'map' ? 'List Feed' : 'Map Feed'}</span>
        </button>
      </nav>

      {viewMode === 'map' ? (
        <div className="mt-1 pb-6">
          <CityMapFeed />
        </div>
      ) : (
        <div className="flex flex-col gap-4 mt-2">
        {status === 'pending' ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-surface-container-low rounded-[16px] h-48 w-full animate-pulse" />
            ))}
          </div>
        ) : status === 'error' ? (
          <div className="p-4 text-error text-center bg-error-container/30 rounded-xl">Failed to load feed</div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20">
            <span className="material-symbols-outlined text-5xl mb-3 text-on-surface-variant/50">eco</span>
            <h3 className="text-xl font-bold text-on-surface mb-2">It's quiet here</h3>
            <p className="text-on-surface-variant">Be the first to post something in {activeCity}.</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))
        )}

        {isFetchingNextPage && (
          <div className="py-6 flex justify-center text-primary">
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        
        {!hasNextPage && posts.length > 0 && (
          <div className="py-8 text-center text-on-surface-variant font-label-md text-label-md">
            You've reached the bottom of the wave
          </div>
        )}
        </div>
      )}
    </div>
  );
};

export default Feed;
