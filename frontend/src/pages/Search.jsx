import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import PostCard from '../components/feed/PostCard';

const Search = () => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [type, setType] = useState('all'); // all, users, posts, rooms
  const { activeCity } = useUIStore();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 500);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: results, isLoading } = useQuery({
    queryKey: ['search', debouncedQuery, type, activeCity],
    queryFn: async () => {
      const res = await apiClient.get('/search', {
        params: { q: debouncedQuery, type, city: activeCity },
      });
      return res.data;
    },
    enabled: debouncedQuery.trim().length > 0,
  });

  return (
    <div className="w-full">
      {/* Search Bar */}
      <div className="sticky top-14 z-20 bg-bg-primary/90 backdrop-blur-md pb-4 pt-2">
        <div className="relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input 
            type="text" 
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${activeCity}...`}
            className="w-full bg-bg-surface border border-border-default focus:border-accent-blue rounded-full py-3 pl-12 pr-4 text-white placeholder-text-muted outline-none transition-colors shadow-sm"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-white">
              ✕
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar">
          {['all', 'users', 'posts', 'rooms'].map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold capitalize whitespace-nowrap transition-colors ${
                type === t 
                  ? 'bg-white text-black' 
                  : 'bg-bg-surface border border-border-default text-text-secondary hover:text-white hover:border-border-subtle'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-4 pb-20">
        {!debouncedQuery ? (
          <div className="text-center py-20 text-text-muted">
            Search for people, posts, hashtags, or rooms.
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-10 text-accent-blue"><div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="space-y-6">
            
            {/* Users */}
            {(type === 'all' || type === 'users') && results?.users?.length > 0 && (
              <div>
                {type === 'all' && <h3 className="font-bold text-white mb-3 text-lg">People</h3>}
                <div className="space-y-2">
                  {results.users.map(u => (
                    <div key={u._id} onClick={() => navigate(`/profile/${u.username}`)} className="flex items-center gap-3 p-3 bg-bg-surface rounded-xl border border-border-default hover:bg-bg-raised cursor-pointer transition-colors">
                      <img src={u.avatar} alt="Avatar" className="w-12 h-12 rounded-full border border-border-subtle bg-bg-raised object-cover" />
                      <div className="flex flex-col">
                        <span className="font-bold text-white text-sm">{u.displayName}</span>
                        <span className="text-xs text-text-muted">@{u.username}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rooms */}
            {(type === 'all' || type === 'rooms') && results?.rooms?.length > 0 && (
              <div>
                {type === 'all' && <h3 className="font-bold text-white mb-3 text-lg mt-6">Rooms</h3>}
                <div className="space-y-2">
                  {results.rooms.map(r => (
                    <div key={r._id} onClick={() => navigate(`/rooms/${r.slug}`)} className="flex items-center gap-3 p-3 bg-bg-surface rounded-xl border border-border-default hover:bg-bg-raised cursor-pointer transition-colors">
                      <div className="w-10 h-10 rounded-lg bg-bg-raised flex items-center justify-center text-xl">{r.icon}</div>
                      <div className="flex flex-col">
                        <span className="font-bold text-white text-sm">{r.name}</span>
                        <span className="text-xs text-text-muted line-clamp-1">{r.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Posts */}
            {(type === 'all' || type === 'posts') && results?.posts?.length > 0 && (
              <div>
                {type === 'all' && <h3 className="font-bold text-white mb-3 text-lg mt-6">Posts</h3>}
                <div className="space-y-0">
                  {results.posts.map(p => (
                    <PostCard key={p._id} post={p} />
                  ))}
                </div>
              </div>
            )}

            {results?.users?.length === 0 && results?.posts?.length === 0 && results?.rooms?.length === 0 && (
              <div className="text-center py-20 text-text-muted">
                No results found for "{debouncedQuery}"
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
