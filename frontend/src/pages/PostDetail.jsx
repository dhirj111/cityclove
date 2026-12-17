import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import apiClient from '../api/axios';
import PostCard from '../components/feed/PostCard';
import CommentTree from '../components/feed/CommentTree';

const PostDetail = () => {
  const { postId } = useParams();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const [commentContent, setCommentContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: post, isLoading: isPostLoading, error: postError } = useQuery({
    queryKey: ['post', postId],
    queryFn: async () => {
      const res = await apiClient.get(`/posts/${postId}`);
      return res.data.post;
    },
    retry: false,
  });

  const { data: commentsData, isLoading: isCommentsLoading, refetch: refetchComments } = useQuery({
    queryKey: ['comments', postId],
    queryFn: async () => {
      const res = await apiClient.get(`/comments/post/${postId}`, { params: { limit: 100 } });
      return res.data;
    },
  });

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentContent.trim() || !isAuthenticated) return;
    setIsSubmitting(true);
    try {
      await apiClient.post(`/comments/post/${postId}`, {
        content: commentContent,
        isAnonymous,
      });
      setCommentContent('');
      refetchComments();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isPostLoading) return <div className="p-8 text-center text-primary animate-pulse">Loading post...</div>;
  if (postError || !post) return <div className="p-8 text-center text-error">Post not found</div>;

  return (
    <div className="w-full pb-20">
      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 mb-4 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors px-4 sm:px-0"
      >
        <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        <span>Post</span>
      </button>

      <div className="bg-surface-container-lowest border-y sm:border border-outline-variant/40 sm:rounded-xl p-4 sm:p-6 shadow-sm">
        <PostCard post={post} isDetail={true} />
      </div>

      <div className="mt-4 md:mt-6">
        {/* Comment Input */}
        {isAuthenticated ? (
          <div className="bg-surface-container-lowest border-y sm:border border-outline-variant/40 sm:rounded-xl p-4 mb-6 shadow-sm flex gap-3">
            <img 
              src={isAnonymous ? 'https://api.dicebear.com/7.x/bottts/svg?seed=anon' : useAuthStore.getState().user?.avatar} 
              alt="Avatar" 
              className={`w-10 h-10 rounded-lg object-cover shrink-0 ${isAnonymous ? 'border border-outline-variant border-dashed opacity-80' : 'bg-surface-container'}`} 
            />
            <form onSubmit={handleCommentSubmit} className="flex-1 flex flex-col gap-3">
              <textarea
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="Post your reply..."
                className="w-full bg-transparent text-on-surface text-base resize-none outline-none placeholder-on-surface-variant min-h-[60px]"
              />
              <div className="flex justify-between items-center border-t border-outline-variant/30 pt-3">
                <button 
                  type="button"
                  onClick={() => setIsAnonymous(!isAnonymous)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    isAnonymous ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Anon
                </button>
                <button 
                  type="submit" 
                  disabled={!commentContent.trim() || isSubmitting}
                  className="px-5 py-1.5 rounded-lg bg-primary text-on-primary disabled:opacity-50 text-sm font-semibold hover:opacity-95"
                >
                  Reply
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center p-6 bg-surface-container-lowest border-y sm:border border-outline-variant/40 sm:rounded-xl mb-6 shadow-sm">
            <p className="text-on-surface-variant mb-3">Log in to reply to this post</p>
            <button onClick={() => navigate('/')} className="px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">Log in or sign up</button>
          </div>
        )}

        {/* Comments List */}
        <div className="bg-surface-container-lowest border-y sm:border border-outline-variant/40 sm:rounded-xl sm:px-4 py-2 shadow-sm">
          {isCommentsLoading ? (
            <div className="p-8 text-center text-primary animate-pulse">Loading replies...</div>
          ) : commentsData?.data?.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant">No replies yet.</div>
          ) : (
            <CommentTree comments={commentsData?.data || []} postId={post._id} />
          )}
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
