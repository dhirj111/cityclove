// ============================================================
// CityClove — Rooms Page (redesigned)
// Matches the CityClove reference design:
//   • Hero search banner
//   • Joined Rooms bento grid
//   • Category filter chips
//   • Discover Rooms horizontal list with Join/Leave buttons
//   • Editor's Pick featured card
//
// API alignment:
//   GET /rooms?city=   → res.data.rooms (array with isJoined, isHot etc.)
//   POST /rooms/:id/join   → success
//   POST /rooms/:id/leave  → success
// ============================================================

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';
import apiClient from '../api/axios';
import { formatCount } from '../utils/formatNumber';

const CATEGORIES = ['All', 'News', 'Food', 'Events', 'Students', 'Startups', 'Design'];

const ROOM_EMOJIS = {
  news: '🗞️', food: '🍜', events: '🎉', students: '🎓',
  startups: '🚀', design: '🖼️', memes: '😂', jobs: '💼',
  politics: '🏛️', social: '🤝',
};

const ROOM_BG = {
  news: 'bg-yellow-50', food: 'bg-orange-50', events: 'bg-pink-50',
  students: 'bg-blue-50', startups: 'bg-yellow-50', design: 'bg-pink-50',
  memes: 'bg-purple-50', jobs: 'bg-green-50', politics: 'bg-slate-50', social: 'bg-teal-50',
};

const getRoomEmoji = (room) =>
  room.icon || ROOM_EMOJIS[room.slug?.toLowerCase()] || '🏠';

const getRoomBg = (room) =>
  ROOM_BG[room.slug?.toLowerCase()] || 'bg-surface-container-high';

const Rooms = () => {
  const { activeCity } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // ── Fetch rooms ──────────────────────────────────────────────
  const { data: rooms = [], isLoading, error } = useQuery({
    queryKey: ['rooms', activeCity],
    queryFn: async () => {
      const res = await apiClient.get('/rooms', { params: { city: activeCity } });
      return res.data.rooms; // backend: success(res, { rooms })
    },
    enabled: !!activeCity,
  });

  // ── Join / Leave ─────────────────────────────────────────────
  const joinMutation = useMutation({
    mutationFn: ({ roomId, isJoined }) =>
      isJoined
        ? apiClient.post(`/rooms/${roomId}/leave`)
        : apiClient.post(`/rooms/${roomId}/join`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms', activeCity] }),
  });

  const handleJoin = (e, room) => {
    e.stopPropagation();
    if (!isAuthenticated) return navigate('/');
    joinMutation.mutate({ roomId: room._id, isJoined: room.isJoined });
  };

  // ── Filter / search ──────────────────────────────────────────
  const filteredRooms = useMemo(() => {
    let list = rooms;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.slug?.toLowerCase().includes(q)
      );
    }
    if (activeCategory !== 'All') {
      list = list.filter(
        (r) =>
          r.slug?.toLowerCase() === activeCategory.toLowerCase() ||
          r.name.toLowerCase().includes(activeCategory.toLowerCase())
      );
    }
    return list;
  }, [rooms, searchQuery, activeCategory]);

  const joinedRooms = rooms.filter((r) => r.isJoined).slice(0, 3);
  const discoverRooms = filteredRooms.filter((r) => !r.isJoined);

  // ── Skeletons ────────────────────────────────────────────────
  if (!activeCity) {
    return (
      <div className="p-8 text-center text-on-surface-variant">
        Select a city first
      </div>
    );
  }

  return (
    <div className="pb-10 space-y-8">
      {/* ── Hero Search Banner ─────────────────────────────────── */}
      <section>
        <div className="relative overflow-hidden rounded-xl bg-primary px-6 py-10 text-on-primary shadow-xl">
          <div className="relative z-10 max-w-lg">
            <h1 className="text-headline-lg-mobile md:text-headline-lg font-headline-lg font-bold mb-2 text-on-primary">
              Find your vibe.
            </h1>
            <p className="text-label-md opacity-90 mb-6">
              Connect with locals in curated community rooms tailored to your interests.
            </p>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rooms, topics or interests..."
                className="w-full pl-12 pr-4 py-4 rounded-lg bg-surface border-none focus:ring-4 focus:ring-primary/20 text-on-surface placeholder:text-outline transition-all shadow-sm"
              />
            </div>
          </div>
          {/* Decorative elements */}
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute right-10 bottom-0 opacity-20 pointer-events-none">
            <span className="material-symbols-outlined text-[160px]">groups</span>
          </div>
        </div>
      </section>

      {/* ── Joined Rooms bento ───────────────────────────────── */}
      {joinedRooms.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-headline-md font-headline-md text-on-surface">Joined Rooms</h2>
            {rooms.filter((r) => r.isJoined).length > 3 && (
              <button
                onClick={() => setActiveCategory('All')}
                className="text-primary text-label-md font-semibold hover:underline"
              >
                View All
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {joinedRooms.map((room) => (
              <div
                key={room._id}
                onClick={() => navigate(`/rooms/${room.slug || room._id}`)}
                className="group bg-surface-container-lowest p-5 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/20 hover:shadow-lg transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div
                    className={`w-12 h-12 flex items-center justify-center text-2xl rounded-lg group-hover:scale-110 transition-transform ${getRoomBg(room)}`}
                  >
                    {getRoomEmoji(room)}
                  </div>
                  {room.todayPostCount > 0 && (
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-bold rounded uppercase tracking-wider">
                      Active
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-on-surface text-body-md mb-1 leading-tight">
                  {room.name}
                </h3>
                <p className="text-on-surface-variant text-label-md line-clamp-2">
                  {room.description}
                </p>
                <div className="mt-4 flex items-center text-label-sm text-outline gap-1">
                  <span className="material-symbols-outlined text-[16px]">person</span>
                  {formatCount(room.memberCount)} members
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Category Chips ───────────────────────────────────── */}
      <section className="overflow-hidden">
        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide snap-x">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`snap-start flex-none px-5 py-2.5 rounded-full font-label-md text-label-md transition-colors ${
                activeCategory === cat
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-high text-on-surface-variant hover:bg-outline-variant'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* ── Discover Rooms ───────────────────────────────────── */}
      <section>
        <h2 className="text-headline-md font-headline-md text-on-surface mb-5">
          {searchQuery || activeCategory !== 'All' ? 'Results' : 'Discover Rooms'}
        </h2>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-surface-container-high animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="text-error p-4 text-center">Failed to load rooms</div>
        ) : discoverRooms.length === 0 && filteredRooms.length > 0 ? (
          <div className="text-center py-10 text-on-surface-variant text-label-md">
            You've joined all matching rooms!
          </div>
        ) : discoverRooms.length === 0 ? (
          <div className="text-center py-10 text-on-surface-variant text-label-md">
            No rooms found{searchQuery ? ` for "${searchQuery}"` : ''}
          </div>
        ) : (
          <div className="space-y-3">
            {discoverRooms.map((room) => (
              <div
                key={room._id}
                onClick={() => navigate(`/rooms/${room.slug || room._id}`)}
                className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/10 shadow-sm hover:border-primary/20 transition-all cursor-pointer"
              >
                <div
                  className={`w-14 h-14 flex-none flex items-center justify-center text-3xl rounded-xl ${getRoomBg(room)}`}
                >
                  {getRoomEmoji(room)}
                </div>
                <div className="flex-grow min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-on-surface text-body-md truncate">
                      {room.name}
                    </h3>
                    {room.isHot && (
                      <span className="flex-none flex items-center gap-1 text-[10px] font-bold text-breaking bg-breaking/10 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-breaking animate-pulse inline-block" />
                        HOT
                      </span>
                    )}
                  </div>
                  <p className="text-label-md text-on-surface-variant truncate">
                    {room.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-label-sm font-bold text-primary">
                      #{room.slug || room.name}
                    </span>
                    <span className="text-label-sm text-outline">
                      • {formatCount(room.memberCount)} members
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleJoin(e, room)}
                  disabled={joinMutation.isPending}
                  className="flex-none bg-primary text-on-primary px-5 py-2 rounded-lg font-label-md active:scale-95 transition-transform disabled:opacity-60 hover:bg-primary/90"
                >
                  Join
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ── Editor's Pick featured card ───────────────────── */}
        {!searchQuery && activeCategory === 'All' && !isLoading && (
          <div className="relative overflow-hidden rounded-xl bg-surface-variant h-48 flex items-center px-8 mt-6">
            <div className="relative z-10 max-w-[60%]">
              <span className="inline-block px-3 py-1 bg-white/80 backdrop-blur-sm text-primary text-[10px] font-bold rounded-full mb-3 uppercase tracking-widest">
                Editor's Pick
              </span>
              <h3 className="text-headline-md font-headline-md text-on-surface mb-2">
                Sustainable City Life
              </h3>
              <p className="text-label-md text-on-surface-variant">
                Join 15k+ residents building a greener, more livable urban future.
              </p>
              <button className="mt-4 flex items-center gap-2 text-primary font-bold hover:gap-3 transition-all text-label-md">
                Learn more
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
            <div className="absolute right-0 top-0 h-full w-[45%] opacity-80 md:opacity-100">
              <img
                className="w-full h-full object-cover rounded-l-[40px]"
                src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400&q=80"
                alt="Sustainable city"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Rooms;
