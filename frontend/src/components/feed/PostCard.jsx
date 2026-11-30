import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../../store/authStore';
import apiClient from '../../api/axios';
import { formatRelativeTime } from '../../utils/formatDate';

const PostCard = ({ post, isDetail = false }) => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const isLiked = post.likes?.includes(user?._id);
  const likeCount = post.likeCount || 0;
  const commentCount = post.commentCount || 0;
  const isAnonymous = post.isAnonymous;
  const author = isAnonymous 
    ? { displayName: 'Anonymous', username: 'anon', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=anon' } 
    : (post.author || { displayName: 'User', username: 'user', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=user' });

  const likeMutation = useMutation({
    mutationFn: () => apiClient.post(`/posts/${post._id}/like`),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['feed'] });
      // Optimistic update omitted for brevity, focusing on new UI format
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      if (isDetail) queryClient.invalidateQueries({ queryKey: ['post', post._id] });
    }
  });

  const handleLike = (e) => {
    e.stopPropagation();
    if (!isAuthenticated) return navigate('/');
    likeMutation.mutate();
  };

  const handleCardClick = () => {
    if (!isDetail) {
      navigate(`/post/${post._id}`);
    }
  };

  const handleAuthorClick = (e) => {
    e.stopPropagation();
    if (!isAnonymous && author?.username) {
      navigate(`/profile/${author.username}`);
    }
  };

  return (
    <article 
      onClick={handleCardClick}
      className={`bg-surface-container-lowest rounded-[16px] mx-margin-mobile md:mx-0 flex flex-col transition-transform duration-200 glass-shadow hover:glass-shadow-hover cursor-pointer ${isDetail ? 'mb-0 cursor-default' : 'mb-4 hover:-translate-y-0.5'}`}
    >
      <div className={`p-5 flex justify-between items-start ${post.mediaUrls?.length > 0 ? 'pb-3' : ''}`}>
        <div className="flex items-center gap-3">
          <div 
            onClick={handleAuthorClick}
            className={`w-10 h-10 rounded-full overflow-hidden border border-surface-variant shrink-0 ${!isAnonymous ? 'cursor-pointer' : ''}`}
          >
            <img 
              src={author.avatar} 
              alt="Avatar" 
              className="w-full h-full object-cover bg-surface-container-low"
            />
          </div>
          <div className="flex flex-col">
            <h3 
              onClick={handleAuthorClick}
              className={`font-label-md text-label-md font-bold text-on-surface ${!isAnonymous ? 'hover:underline cursor-pointer' : ''}`}
            >
              {author.displayName}
            </h3>
            <p className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
              {formatRelativeTime(post.createdAt)}
              {post.category && ` • ${post.category}`}
            </p>
          </div>
        </div>
        
        {/* Top Right Menu */}
        <button onClick={(e) => e.stopPropagation()} className="text-on-surface-variant hover:bg-surface-variant/50 p-1.5 rounded-full transition-colors">
          <span className="material-symbols-outlined">more_horiz</span>
        </button>
      </div>

      <p className="font-body-md text-body-md text-on-surface px-5 pb-3 whitespace-pre-wrap">
        {post.content}
      </p>

      {/* Media Attachment */}
      {post.mediaUrls?.length > 0 && (
        <div className="w-full bg-surface-variant relative max-h-[400px] overflow-hidden">
          <img 
            src={post.mediaUrls[0]} 
            alt="Attachment" 
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Poll Attachment */}
      {post.poll && Array.isArray(post.poll.options) && post.poll.options.length > 0 && (
        <div className="px-5 pb-2">
          <div className="flex flex-col gap-3 mt-2">
            {(() => {
              const totalVotes = post.poll.totalVotes || post.poll.options.reduce((sum, opt) => sum + (Array.isArray(opt.voters) ? opt.voters.length : (typeof opt.votes === 'number' ? opt.votes : 0)), 0) || 1;
              return post.poll.options.map((opt, i) => {
                const optVotes = Array.isArray(opt.voters) ? opt.voters.length : (typeof opt.votes === 'number' ? opt.votes : 0);
                const percentage = Math.round((optVotes / totalVotes) * 100) || 0;
                const hasVoted = (Array.isArray(opt.voters) && opt.voters.some(v => String(v) === String(user?._id))) ||
                                 (Array.isArray(post.poll.voters) && post.poll.voters.some(v => String(v) === String(user?._id)));
                
                return (
                  <button 
                    key={opt._id || i}
                    onClick={(e) => e.stopPropagation()}
                    className="relative w-full text-left bg-surface rounded-xl border border-outline-variant p-4 overflow-hidden group hover:border-primary transition-colors cursor-pointer"
                  >
                    <div 
                      className="absolute inset-y-0 left-0 bg-primary-fixed z-0 rounded-l-xl transition-all"
                      style={{ width: `${hasVoted ? percentage : 0}%` }}
                    />
                    <div className="relative z-10 flex justify-between items-center">
                      <span className="font-label-md text-label-md font-bold text-on-surface">{opt.text}</span>
                      {hasVoted && <span className="font-label-sm text-label-sm font-bold text-primary">{percentage}%</span>}
                    </div>
                  </button>
                );
              });
            })()}
          </div>
          <p className="font-label-sm text-label-sm text-on-surface-variant text-right mt-3">
            {post.poll.totalVotes || post.poll.options.reduce((sum, opt) => sum + (Array.isArray(opt.voters) ? opt.voters.length : (typeof opt.votes === 'number' ? opt.votes : 0)), 0)} votes
          </p>
        </div>
      )}

      <div className={`p-5 ${post.mediaUrls?.length > 0 ? 'pt-3' : 'pt-0'}`}>
        <div className="flex items-center justify-between border-t border-surface-variant/40 pt-3">
          
          <button 
            onClick={handleLike}
            className={`flex items-center gap-1.5 transition-colors py-2 px-3 rounded-lg hover:bg-primary/5 ${isLiked ? 'text-primary' : 'text-on-surface-variant hover:text-primary'}`}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: `'FILL' ${isLiked ? 1 : 0}` }}>
              {isLiked ? 'favorite' : 'thumb_up'}
            </span>
            <span className="font-label-sm text-label-sm">{likeCount > 0 ? likeCount : ''}</span>
          </button>
          
          <button className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors py-2 px-3 rounded-lg hover:bg-primary/5">
            <span className="material-symbols-outlined text-[20px]">chat_bubble</span>
            <span className="font-label-sm text-label-sm">{commentCount > 0 ? commentCount : ''}</span>
          </button>
          
          <button onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors py-2 px-3 rounded-lg hover:bg-primary/5">
            <span className="material-symbols-outlined text-[20px]">share</span>
            <span className="font-label-sm text-label-sm hidden sm:inline">Share</span>
          </button>
          
        </div>
      </div>
    </article>
  );
};

export default PostCard;
