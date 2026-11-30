import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import PostCard from '../components/feed/PostCard';
import { formatCount } from '../utils/formatNumber';

const RoomDetail = () => {
  const { roomId } = useParams(); // Using slug as ID for simplicity
  const { isAuthenticated } = useAuthStore();
  const { openComposeModal } = useUIStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch Room Data
  const { data: room, isLoading: isLoadingRoom } = useQuery({
    queryKey: ['room', roomId],
    queryFn: async () => {
      // In real app, we'd fetch room by slug. For now, assume id = slug if matched
      const res = await apiClient.get(`/rooms`);
      const matched = res.data.rooms.find(r => r.slug === roomId);
      if (!matched) throw new Error('Room not found');
      // Fetch details
      const detailRes = await apiClient.get(`/rooms/${matched._id}`);
      return detailRes.data.room;
    },
    retry: false,
  });

  // Fetch Posts
  const { data: feedData, isLoading: isLoadingPosts } = useQuery({
    queryKey: ['roomFeed', room?._id],
    queryFn: async () => {
      const res = await apiClient.get(`/posts/room/${room._id}`);
      return res.data;
    },
    enabled: !!room?._id,
  });

  const toggleJoinMutation = useMutation({
    mutationFn: (isJoining) => apiClient.post(`/rooms/${room._id}/${isJoining ? 'join' : 'leave'}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['room', roomId] }),
  });

  if (isLoadingRoom) return <div className="p-8 text-center text-accent-blue animate-pulse">Loading room...</div>;
  if (!room) return <div className="p-8 text-center text-danger">Room not found</div>;

  return (
    <div className="w-full">
      
      {/* Room Header Banner */}
      <div className="bg-bg-surface border border-border-default rounded-2xl p-6 mb-6 relative overflow-hidden shadow-sm">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-blue via-accent-purple to-transparent opacity-50" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-bg-raised border border-border-subtle flex items-center justify-center text-4xl shadow-glow-sm">
              {room.icon}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">{room.name}</h1>
              <p className="text-sm text-text-muted">{room.description}</p>
              <div className="flex items-center gap-3 mt-2 text-xs font-medium text-text-secondary">
                <span className="flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                  {formatCount(room.memberCount)}
                </span>
                <span>·</span>
                <span className="text-live">{formatCount(room.todayPostCount)} posts today</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button 
              onClick={() => openComposeModal(room.slug)}
              className="flex-1 sm:flex-none py-2 px-4 bg-bg-raised hover:bg-border-subtle border border-border-default text-white rounded-xl font-medium transition-colors"
            >
              Post Here
            </button>
            <button 
              onClick={() => {
                if (!isAuthenticated) return navigate('/');
                toggleJoinMutation.mutate(!room.isJoined);
              }}
              disabled={toggleJoinMutation.isPending}
              className={`flex-1 sm:flex-none py-2 px-6 rounded-xl font-bold transition-all disabled:opacity-50 ${
                room.isJoined 
                  ? 'bg-transparent border border-border-subtle text-text-muted hover:text-white hover:border-white' 
                  : 'bg-accent-blue text-white shadow-glow hover:bg-accent-blue/90'
              }`}
            >
              {toggleJoinMutation.isPending ? '...' : room.isJoined ? 'Joined' : 'Join Room'}
            </button>
          </div>
        </div>
      </div>

      {/* Feed */}
      {isLoadingPosts ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-48 w-full" />)}
        </div>
      ) : feedData?.data?.length === 0 ? (
        <div className="text-center py-16 bg-bg-surface border border-border-default rounded-xl">
          <div className="text-5xl mb-3 opacity-50">{room.icon}</div>
          <h3 className="text-lg font-bold text-white mb-2">No posts yet</h3>
          <p className="text-sm text-text-secondary mb-4">Be the first to start a discussion in {room.name}</p>
          <button onClick={() => openComposeModal(room.slug)} className="btn-primary">Create Post</button>
        </div>
      ) : (
        <div className="space-y-0">
          {feedData?.data?.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      )}

    </div>
  );
};

export default RoomDetail;
