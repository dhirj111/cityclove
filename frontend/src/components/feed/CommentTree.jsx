import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { formatRelativeTime } from '../../utils/formatDate';
import { formatCount } from '../../utils/formatNumber';
import apiClient from '../../api/axios';
import useAuthStore from '../../store/authStore';

const Comment = ({ comment, postId, level = 0 }) => {
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [isReplying, setIsReplying] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [localLiked, setLocalLiked] = useState(comment.isLiked);
  const [localLikeCount, setLocalLikeCount] = useState(comment.likeCount);

  const handleLike = async () => {
    if (!isAuthenticated) return;
    const prev = localLiked;
    setLocalLiked(!prev);
    setLocalLikeCount(c => prev ? c - 1 : c + 1);
    try {
      await apiClient.post(`/comments/${comment._id}/like`);
    } catch (err) {
      setLocalLiked(prev);
      setLocalLikeCount(c => prev ? c + 1 : c - 1);
    }
  };

  const submitReplyMutation = useMutation({
    mutationFn: (data) => apiClient.post(`/comments/post/${postId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      setIsReplying(false);
      setReplyContent('');
    },
  });

  const handleReplySubmit = () => {
    if (!replyContent.trim()) return;
    submitReplyMutation.mutate({
      content: replyContent,
      parentCommentId: comment._id,
      isAnonymous,
    });
  };

  return (
    <div className={`flex gap-3 py-3 ${level > 0 ? 'ml-4 sm:ml-10 mt-2 relative before:absolute before:left-[-16px] sm:before:left-[-24px] before:top-8 before:w-4 sm:before:w-6 before:h-px before:bg-border-subtle' : 'border-b border-border-default last:border-0'}`}>
      {level > 0 && (
        <div className="absolute left-[-16px] sm:left-[-24px] top-0 bottom-0 w-px bg-border-subtle -z-10" />
      )}
      
      <img 
        src={comment.author?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=anon'} 
        alt="Avatar" 
        className={`w-8 h-8 rounded-full object-cover shrink-0 ${comment.author?.isAnonymous ? 'border border-border-default border-dashed opacity-80' : 'bg-bg-raised'}`} 
      />
      
      <div className="flex-1 min-w-0">
        <div className="bg-bg-raised rounded-2xl rounded-tl-sm p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-white text-sm">{comment.author?.displayName}</span>
            {comment.author?.role === 'publisher' && <span className="badge-publisher text-[10px] px-1.5 py-0">Publisher</span>}
            <span className="text-xs text-text-muted">· {formatRelativeTime(comment.createdAt)}</span>
          </div>
          <p className="text-text-primary text-sm whitespace-pre-wrap break-words">{comment.content}</p>
        </div>

        <div className="flex items-center gap-4 mt-2 px-2">
          <button 
            onClick={handleLike} 
            className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${localLiked ? 'text-breaking' : 'text-text-muted hover:text-text-secondary'}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill={localLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
            {localLikeCount > 0 && formatCount(localLikeCount)}
          </button>
          
          {level < 2 && (
            <button 
              onClick={() => setIsReplying(!isReplying)}
              className="text-xs font-semibold text-text-muted hover:text-text-secondary transition-colors"
            >
              Reply
            </button>
          )}
        </div>

        <AnimatePresence>
          {isReplying && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 flex gap-2"
            >
              <img src={isAnonymous ? 'https://api.dicebear.com/7.x/bottts/svg?seed=anon' : user?.avatar} alt="Avatar" className="w-6 h-6 rounded-full object-cover opacity-80" />
              <div className="flex-1 bg-bg-surface border border-accent-blue/30 rounded-xl rounded-tl-sm p-2 flex flex-col gap-2">
                <textarea 
                  autoFocus
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Write a reply..."
                  className="w-full bg-transparent text-sm text-white resize-none outline-none min-h-[40px]"
                />
                <div className="flex justify-between items-center border-t border-border-subtle pt-2">
                  <button 
                    onClick={() => setIsAnonymous(!isAnonymous)}
                    className={`text-[10px] font-bold px-2 py-1 rounded-full border ${isAnonymous ? 'bg-white text-black border-white' : 'border-border-default text-text-muted'}`}
                  >
                    Anon
                  </button>
                  <div className="flex gap-2">
                    <button onClick={() => setIsReplying(false)} className="text-xs font-medium text-text-muted hover:text-white px-2">Cancel</button>
                    <button 
                      onClick={handleReplySubmit}
                      disabled={!replyContent.trim() || submitReplyMutation.isPending}
                      className="text-xs font-bold bg-accent-blue text-white px-3 py-1 rounded-full disabled:opacity-50"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-1">
            {comment.replies.map(reply => (
              <Comment key={reply._id} comment={reply} postId={postId} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const CommentTree = ({ comments, postId }) => {
  return (
    <div className="w-full">
      {comments.map(comment => (
        <Comment key={comment._id} comment={comment} postId={postId} />
      ))}
    </div>
  );
};

export default CommentTree;
