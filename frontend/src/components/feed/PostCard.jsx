import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../../store/authStore';
import apiClient from '../../api/axios';
import { formatRelativeTime } from '../../utils/formatDate';

const renderContentWithHashtags = (text) => {
  if (!text) return null;
  const parts = String(text).split(/(#[a-zA-Z0-9_]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('#') && part.length > 1) {
      return (
        <span key={idx} className="text-light-primary font-medium">
          {part}
        </span>
      );
    }
    return part;
  });
};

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
    : post.author || { displayName: 'User', username: 'user', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=user' };

  const isBreaking =
    post.isBreaking ||
    post.category === 'alert' ||
    post.category === 'breaking' ||
    post.category === 'Emergency';

  const likeMutation = useMutation({
    mutationFn: () => apiClient.post(`/posts/${post._id}/like`),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['feed'] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      if (isDetail) queryClient.invalidateQueries({ queryKey: ['post', post._id] });
    },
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
      className={`px-gutter-md pt-gutter-12 pb-gutter-xs flex flex-col gap-gutter-sm border-b transition-colors ${
        isBreaking
          ? 'bg-light-error-container/25 border-light-error/25'
          : 'bg-light-surface-container-lowest border-light-outline-variant/60'
      } ${isDetail ? 'cursor-default' : 'cursor-pointer hover:bg-light-surface-container-low/40'}`}
    >
      {/* Author Header */}
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div
            onClick={handleAuthorClick}
            className={`w-9 h-9 rounded-full overflow-hidden border border-light-outline-variant/60 shrink-0 ${
              !isAnonymous ? 'cursor-pointer' : ''
            }`}
          >
            <img
              src={author.avatar}
              alt={author.displayName}
              className="w-full h-full object-cover bg-light-surface-container-low"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <h3
              onClick={handleAuthorClick}
              className={`font-headline text-title-sm text-light-on-surface truncate ${
                !isAnonymous ? 'hover:underline cursor-pointer' : ''
              }`}
            >
              {author.displayName}
            </h3>
            <p className="font-label text-label-sm text-light-on-surface-variant flex items-center gap-1 flex-wrap">
              <span>{formatRelativeTime(post.createdAt)}</span>
              {post.ward && <span>· {post.ward}</span>}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label="Post options"
          className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-title-lg">more_horiz</span>
        </button>
      </header>

      {/* Post Content with inline BREAKING badge + emerald hashtags */}
      <p className="font-body text-body-md text-light-on-surface whitespace-pre-wrap">
        {isBreaking && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-light-error text-light-on-error font-mono text-[11px] font-bold tracking-wider uppercase mr-2 align-middle">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            BREAKING
          </span>
        )}
        {renderContentWithHashtags(post.content)}
      </p>

      {/* Full-Bleed Media Attachment */}
      {post.mediaUrls?.length > 0 && (
        <div className="-mx-gutter-md bg-light-surface-container-low max-h-[420px] overflow-hidden">
          <img
            src={post.mediaUrls[0]}
            alt="Post attachment"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Poll Attachment */}
      {post.poll && Array.isArray(post.poll.options) && post.poll.options.length > 0 && (
        <div className="flex flex-col gap-gutter-sm pt-1">
          {(() => {
            const totalVotes =
              post.poll.totalVotes ||
              post.poll.options.reduce(
                (sum, opt) => sum + (Array.isArray(opt.voters) ? opt.voters.length : typeof opt.votes === 'number' ? opt.votes : 0),
                0
              ) ||
              1;
            return post.poll.options.map((opt, i) => {
              const optVotes = Array.isArray(opt.voters) ? opt.voters.length : typeof opt.votes === 'number' ? opt.votes : 0;
              const percentage = Math.round((optVotes / totalVotes) * 100) || 0;
              const hasVoted =
                (Array.isArray(opt.voters) && opt.voters.some((v) => String(v) === String(user?._id))) ||
                (Array.isArray(post.poll.voters) && post.poll.voters.some((v) => String(v) === String(user?._id)));

              return (
                <button
                  key={opt._id || i}
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full text-left bg-light-surface-container-low rounded-sm border border-light-outline-variant/70 px-gutter-md py-gutter-12 overflow-hidden hover:border-light-primary transition-colors cursor-pointer"
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-light-secondary-container/70 z-0 transition-all"
                    style={{ width: `${hasVoted ? percentage : 0}%` }}
                  />
                  <div className="relative z-10 flex justify-between items-center">
                    <span className="font-label text-label-lg text-light-on-surface">{opt.text}</span>
                    {hasVoted && <span className="font-label text-label-md text-light-primary font-bold">{percentage}%</span>}
                  </div>
                </button>
              );
            });
          })()}
          <p className="font-label text-label-sm text-light-on-surface-variant text-right">
            {post.poll.totalVotes ||
              post.poll.options.reduce(
                (sum, opt) => sum + (Array.isArray(opt.voters) ? opt.voters.length : typeof opt.votes === 'number' ? opt.votes : 0),
                0
              )}{' '}
            votes
          </p>
        </div>
      )}

      {/* Action Bar: Comment (left) · Heart (center) · Send/Share (right) */}
      <footer className="flex items-center justify-between pt-gutter-xs">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 min-h-[36px] px-gutter-sm rounded-full text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span className="font-label text-label-md">{commentCount > 0 ? commentCount : ''}</span>
        </button>

        <button
          type="button"
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 min-h-[36px] px-gutter-sm rounded-full transition duration-like-pop ease-like-pop active:scale-95 ${
            isLiked
              ? 'text-light-error'
              : 'text-light-on-surface-variant hover:text-light-error hover:bg-light-surface-container-low'
          }`}
        >
          <span
            className="material-symbols-outlined text-[19px]"
            style={{ fontVariationSettings: `'FILL' ${isLiked ? 1 : 0}` }}
          >
            favorite
          </span>
          <span className="font-label text-label-md">{likeCount > 0 ? likeCount : ''}</span>
        </button>

        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label="Share"
          className="inline-flex items-center gap-1.5 min-h-[36px] px-gutter-sm rounded-full text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </footer>
    </article>
  );
};

export default PostCard;
