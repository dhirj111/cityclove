import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import useUIStore from '../../store/uiStore';
import useAuthStore from '../../store/authStore';
import apiClient from '../../api/axios';
import { ROOMS, EMOJI_LIST, CITY_COLORS } from '../../utils/constants';

const ComposeModal = () => {
  const { closeComposeModal, composeInitialRoom, activeCity } = useUIStore();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const textareaRef = useRef(null);

  const [content, setContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(composeInitialRoom || '');
  const [isPollOpen, setIsPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const cityColor = activeCity ? CITY_COLORS[activeCity] : CITY_COLORS.Indore;

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const createPostMutation = useMutation({
    mutationFn: (data) => apiClient.post('/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      closeComposeModal();
    },
  });

  const handleSubmit = () => {
    if (!content.trim() && !isPollOpen) return;
    
    const payload = {
      type: isPollOpen ? 'poll' : 'text',
      content,
      room: selectedRoom || null,
      isAnonymous,
    };

    if (isPollOpen) {
      if (!pollQuestion.trim() || pollOptions.some(o => !o.trim())) return;
      payload.poll = {
        question: pollQuestion,
        options: pollOptions,
        duration: 24 * 60 * 60 * 1000,
      };
    }

    createPostMutation.mutate(payload);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) closeComposeModal();
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
        onClick={handleBackdropClick}
      >
        <motion.div
          initial={{ opacity: 0, y: '100%', scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="w-full sm:max-w-xl bg-bg-surface border-t sm:border border-border-default rounded-t-3xl sm:rounded-3xl shadow-modal overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border-subtle">
            <button onClick={closeComposeModal} className="text-text-muted hover:text-white p-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <div className="flex items-center gap-4">
              {/* Draft button could go here */}
              <button 
                onClick={handleSubmit}
                disabled={(!content.trim() && !isPollOpen) || createPostMutation.isPending}
                className="btn-primary rounded-full px-6 py-1.5"
                style={{ backgroundColor: cityColor }}
              >
                {createPostMutation.isPending ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>

          <div className="p-4 overflow-y-auto no-scrollbar flex-1">
            <div className="flex gap-3">
              <img 
                src={isAnonymous ? 'https://api.dicebear.com/7.x/bottts/svg?seed=anon' : user?.avatar} 
                alt="Avatar" 
                className={`w-12 h-12 rounded-full object-cover shrink-0 ${isAnonymous ? 'border-2 border-border-default border-dashed opacity-80 bg-bg-raised' : 'border border-border-subtle bg-bg-raised'}`} 
              />
              <div className="flex-1 min-w-0">
                {/* Author Info & Room Selector */}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-bold text-white text-sm">
                    {isAnonymous ? 'Anonymous' : user?.displayName}
                  </span>
                  
                  {/* Room Selector */}
                  <select 
                    value={selectedRoom} 
                    onChange={(e) => setSelectedRoom(e.target.value)}
                    className="bg-accent-blue/10 text-accent-blue border border-accent-blue/30 text-xs rounded-full px-2 py-0.5 outline-none appearance-none cursor-pointer"
                  >
                    <option value="">Public in {activeCity}</option>
                    {ROOMS.map(r => (
                      <option key={r.slug} value={r.slug}>{r.icon} {r.name}</option>
                    ))}
                  </select>
                </div>

                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={isPollOpen ? "Add context to your poll..." : "What's happening in your city?"}
                  className="w-full bg-transparent text-white text-xl resize-none outline-none placeholder-text-muted min-h-[100px]"
                />

                {/* Poll Interface */}
                <AnimatePresence>
                  {isPollOpen && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border border-border-default rounded-2xl p-4 mt-2 bg-bg-raised/50"
                    >
                      <input 
                        type="text" 
                        placeholder="Ask a question..."
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        className="w-full bg-transparent border-b border-border-subtle pb-2 mb-4 outline-none text-white font-medium"
                      />
                      <div className="space-y-3">
                        {pollOptions.map((opt, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <input 
                              type="text" 
                              placeholder={`Option ${i + 1}`}
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...pollOptions];
                                newOpts[i] = e.target.value;
                                setPollOptions(newOpts);
                              }}
                              className="input flex-1 py-2"
                            />
                            {pollOptions.length > 2 && (
                              <button onClick={() => setPollOptions(pollOptions.filter((_, idx) => idx !== i))} className="p-2 text-danger">✕</button>
                            )}
                          </div>
                        ))}
                      </div>
                      {pollOptions.length < 4 && (
                        <button 
                          onClick={() => setPollOptions([...pollOptions, ''])}
                          className="mt-3 text-sm text-accent-blue hover:underline"
                        >
                          + Add Option
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="border-t border-border-subtle p-3 flex items-center justify-between relative">
            <div className="flex items-center gap-1">
              {/* Image Upload (Visual only for now) */}
              <button className="p-2 text-accent-blue rounded-full hover:bg-accent-blue/10">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
              </button>
              
              {/* Poll Toggle */}
              <button 
                onClick={() => setIsPollOpen(!isPollOpen)}
                className={`p-2 rounded-full ${isPollOpen ? 'bg-accent-blue text-white' : 'text-accent-blue hover:bg-accent-blue/10'}`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 4v16"></path><path d="M14 8v12"></path><path d="M10 12v8"></path><path d="M6 16v4"></path></svg>
              </button>
              
              {/* Emoji Picker Toggle */}
              <div className="relative">
                <button 
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-2 text-accent-blue rounded-full hover:bg-accent-blue/10"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>
                </button>
                
                {/* Simple Emoji Popover */}
                <AnimatePresence>
                  {showEmojiPicker && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-12 left-0 bg-bg-raised border border-border-default rounded-xl p-3 grid grid-cols-5 gap-2 w-64 shadow-modal z-50"
                    >
                      {EMOJI_LIST.map(emoji => (
                        <button 
                          key={emoji}
                          onClick={() => {
                            setContent(prev => prev + emoji);
                            setShowEmojiPicker(false);
                            textareaRef.current?.focus();
                          }}
                          className="text-2xl hover:scale-125 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Anonymous Toggle */}
            <button 
              onClick={() => setIsAnonymous(!isAnonymous)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors ${
                isAnonymous ? 'bg-white text-black border-white' : 'border-border-default text-text-secondary hover:text-white hover:border-border-subtle'
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              Go Anonymous
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ComposeModal;
