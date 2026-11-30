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

  if (isPostLoading) return <div className="p-8 text-center text-accent-blue animate-pulse">Loading post...</div>;
  if (postError || !post) return <div className="p-8 text-center text-danger">Post not found</div>;

  return (
    <div className="w-full pb-20">
      
      {/* Back button (Desktop) */}
      <div className="hidden md:flex items-center gap-4 mb-4 cursor-pointer text-text-muted hover:text-white" onClick={() => navigate(-1)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        <span className="font-bold">Post</span>
      </div>

      <div className="bg-bg-surface border-y md:border border-border-default md:rounded-2xl p-4 sm:p-6 shadow-sm">
        <PostCard post={post} isDetail={true} />
      </div>

      <div className="mt-4 md:mt-6">
        {/* Comment Input */}
        {isAuthenticated ? (
          <div className="bg-bg-surface border-y md:border border-border-default md:rounded-2xl p-4 mb-6 shadow-sm flex gap-3">
            <img 
              src={isAnonymous ? 'https://api.dicebear.com/7.x/bottts/svg?seed=anon' : useAuthStore.getState().user?.avatar} 
              alt="Avatar" 
              className={`w-10 h-10 rounded-full object-cover shrink-0 ${isAnonymous ? 'border border-border-default border-dashed opacity-80' : 'bg-bg-raised'}`} 
            />
            <form onSubmit={handleCommentSubmit} className="flex-1 flex flex-col gap-3">
              <textarea
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="Post your reply..."
                className="w-full bg-transparent text-white text-lg resize-none outline-none placeholder-text-muted min-h-[60px]"
              />
              <div className="flex justify-between items-center border-t border-border-subtle pt-3">
                <button 
                  type="button"
                  onClick={() => setIsAnonymous(!isAnonymous)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-colors ${
                    isAnonymous ? 'bg-white text-black border-white' : 'border-border-default text-text-muted hover:text-white'
                  }`}
                >
                  Anon
                </button>
                <button 
                  type="submit" 
                  disabled={!commentContent.trim() || isSubmitting}
                  className="btn-primary py-1.5 px-6 rounded-full disabled:opacity-50 text-sm font-bold"
                >
                  Reply
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center p-6 bg-bg-surface border-y md:border border-border-default md:rounded-2xl mb-6 shadow-sm">
            <p className="text-text-secondary mb-3">Log in to reply to this post</p>
            <button onClick={() => navigate('/')} className="btn-primary">Log in or sign up</button>
          </div>
        )}

        {/* Comments List */}
        <div className="bg-bg-surface border-y md:border border-border-default md:rounded-2xl sm:px-4 py-2 shadow-sm">
          {isCommentsLoading ? (
            <div className="p-8 text-center text-accent-blue animate-pulse">Loading replies...</div>
          ) : commentsData?.data?.length === 0 ? (
            <div className="text-center py-12 text-text-muted">No replies yet.</div>
          ) : (
            <CommentTree comments={commentsData?.data || []} postId={post._id} />
          )}
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
