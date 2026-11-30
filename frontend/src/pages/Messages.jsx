import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/axios';
import { getSocket } from '../api/socket';
import useAuthStore from '../store/authStore';
import { formatRelativeTime } from '../utils/formatDate';

const Messages = () => {
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get('user');
  const targetShopSlug = searchParams.get('shop');

  const [activePartnerId, setActivePartnerId] = useState(targetUserId || null);
  const [activeShopSlug, setActiveShopSlug] = useState(targetShopSlug || null);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'direct' | 'business'
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const scrollRef = useRef(null);

  // 1. Fetch all conversations for logged-in user
  const { data: convData, isLoading: isConvsLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await apiClient.get('/messages/conversations');
      return res.data?.conversations || [];
    },
    enabled: !!isAuthenticated,
    refetchInterval: 10000,
  });

  const conversations = convData || [];

  // 2. Fetch active thread messages
  const { data: threadData, isLoading: isThreadLoading } = useQuery({
    queryKey: ['thread', activePartnerId, activeShopSlug],
    queryFn: async () => {
      if (!activePartnerId) return { partner: null, messages: [] };
      const res = await apiClient.get(`/messages/thread/${activePartnerId}`, {
        params: activeShopSlug ? { shopSlug: activeShopSlug } : {},
      });
      return res.data || { partner: null, messages: [] };
    },
    enabled: !!isAuthenticated && !!activePartnerId,
  });

  const messages = threadData?.messages || [];
  const currentPartner = threadData?.partner || activeConversation?.partner;

  // Auto-select conversation or partner from URL
  useEffect(() => {
    if (targetUserId) {
      setActivePartnerId(targetUserId);
      if (targetShopSlug) setActiveShopSlug(targetShopSlug);
    } else if (conversations.length > 0 && !activePartnerId && window.innerWidth >= 768) {
      // On desktop, auto-select first conversation
      const first = conversations[0];
      setActivePartnerId(first.partner?._id);
      setActiveShopSlug(first.shopSlug || null);
      setActiveConversation(first);
    }
  }, [targetUserId, targetShopSlug, conversations, activePartnerId]);

  // Update activeConversation when conversations or activePartnerId changes
  useEffect(() => {
    if (activePartnerId && conversations.length > 0) {
      const match = conversations.find(
        (c) =>
          String(c.partner?._id) === String(activePartnerId) &&
          (activeShopSlug ? c.shopSlug === activeShopSlug : true)
      );
      if (match) setActiveConversation(match);
    }
  }, [activePartnerId, activeShopSlug, conversations]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 3. Socket real-time listener for incoming messages
  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();

    const handleDirectMessage = (newMsg) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      const partnerId =
        String(newMsg.author?._id || newMsg.author) === String(user?._id)
          ? String(newMsg.recipient?._id || newMsg.recipient)
          : String(newMsg.author?._id || newMsg.author);

      if (String(partnerId) === String(activePartnerId)) {
        queryClient.setQueryData(['thread', activePartnerId, activeShopSlug], (old) => {
          if (!old) return { partner: currentPartner, messages: [newMsg] };
          if (old.messages.some((m) => m._id === newMsg._id)) return old;
          return { ...old, messages: [...old.messages, newMsg] };
        });
      }
    };

    socket.on('direct:message', handleDirectMessage);
    return () => {
      socket.off('direct:message', handleDirectMessage);
    };
  }, [isAuthenticated, activePartnerId, activeShopSlug, currentPartner, queryClient, user?._id]);

  // 4. Send Message Mutation
  const sendMutation = useMutation({
    mutationFn: async ({ text, recipientId, shopSlug }) => {
      const res = await apiClient.post('/messages/direct', {
        content: text,
        recipientId,
        shopSlug: shopSlug || undefined,
      });
      return res.data?.message;
    },
    onSuccess: (newMsg) => {
      setMessageText('');
      queryClient.setQueryData(['thread', activePartnerId, activeShopSlug], (old) => {
        if (!old) return { partner: currentPartner, messages: [newMsg] };
        return { ...old, messages: [...old.messages, newMsg] };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activePartnerId) return;
    sendMutation.mutate({
      text: messageText.trim(),
      recipientId: activePartnerId,
      shopSlug: activeShopSlug,
    });
  };

  // 5. User Search for New Chat
  useEffect(() => {
    if (!userSearchQuery.trim() || userSearchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await apiClient.get('/users/search', { params: { q: userSearchQuery } });
        setSearchResults(res.data?.users || []);
      } catch (e) {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchQuery]);

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    if (filterTab === 'business') return c.isBusinessEnquiry;
    if (filterTab === 'direct') return !c.isBusinessEnquiry;
    return true;
  });

  const businessCount = conversations.filter((c) => c.isBusinessEnquiry).length;

  return (
    <div className="w-full max-w-5xl mx-auto px-2 md:px-0 py-2 sm:py-4">
      {/* Container Card */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-sm overflow-hidden h-[calc(100vh-140px)] min-h-[500px] flex">
        
        {/* LEFT PANEL: Conversation List */}
        <aside
          className={`w-full md:w-80 lg:w-96 border-r border-outline-variant/30 flex flex-col bg-surface-container-lowest shrink-0 ${
            activePartnerId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Top Bar */}
          <div className="p-3.5 border-b border-outline-variant/30 flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">chat</span>
                <span>Inbox & Chats</span>
              </h1>
              <p className="text-[11px] text-on-surface-variant">Direct messages and store inquiries</p>
            </div>
            <button
              type="button"
              onClick={() => setIsNewChatModalOpen(true)}
              className="px-2.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 flex items-center gap-1"
              title="Start New Chat"
            >
              <span className="material-symbols-outlined text-sm">edit_square</span>
              <span className="hidden sm:inline">New</span>
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-outline-variant/20 bg-surface-container-low/50 px-2 pt-1.5 gap-1">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                filterTab === 'all'
                  ? 'bg-surface-container-lowest text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All (<span className="tabular-nums">{conversations.length}</span>)
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('direct')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                filterTab === 'direct'
                  ? 'bg-surface-container-lowest text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Direct
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('business')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 ${
                filterTab === 'business'
                  ? 'bg-surface-container-lowest text-amber-700 shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">storefront</span>
              <span>Enquiries</span>
              {businessCount > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-600 text-white rounded-md text-[10px] tabular-nums">
                  {businessCount}
                </span>
              )}
            </button>
          </div>

          {/* Conversation List Scroll */}
          <div className="flex-1 overflow-y-auto divide-y divide-outline-variant/15">
            {isConvsLoading ? (
              <div className="p-6 text-center text-xs text-on-surface-variant">Loading conversations...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant space-y-2">
                <span className="material-symbols-outlined text-3xl text-on-surface-variant/60">inbox</span>
                <div className="font-semibold text-on-surface">No conversations yet</div>
                <p>Start a new chat or send an enquiry from any store page.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected =
                  String(conv.partner?._id) === String(activePartnerId) &&
                  (activeShopSlug ? conv.shopSlug === activeShopSlug : true);

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActivePartnerId(conv.partner?._id);
                      setActiveShopSlug(conv.shopSlug || null);
                      setActiveConversation(conv);
                      setSearchParams({ user: conv.partner?._id, ...(conv.shopSlug ? { shop: conv.shopSlug } : {}) });
                    }}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-surface-container-low ${
                      isSelected ? 'bg-primary/5 border-l-4 border-primary' : ''
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={conv.partner?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                        alt={conv.partner?.username}
                        className="w-11 h-11 rounded-full object-cover border border-outline-variant/40"
                      />
                      {conv.partner?.isSeller && (
                        <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-md p-0.5 flex items-center justify-center shadow-sm" title="Verified Seller">
                          <span className="material-symbols-outlined text-[11px]">storefront</span>
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-xs font-bold text-on-surface truncate">
                          {conv.partner?.displayName || conv.partner?.username}
                        </span>
                        <span className="text-[10px] text-on-surface-variant shrink-0">
                          {formatRelativeTime(conv.updatedAt)}
                        </span>
                      </div>

                      {/* Business Enquiry Tag Badge */}
                      {conv.isBusinessEnquiry && (
                        <div className="mb-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-800 border border-amber-500/30">
                          <span className="material-symbols-outlined text-[12px]">sell</span>
                          <span>Business Enquiry</span>
                          {conv.shopName && <span className="truncate max-w-[120px]">· {conv.shopName}</span>}
                        </div>
                      )}

                      <p className="text-xs text-on-surface-variant truncate">
                        {conv.lastMessage?.content || 'No messages'}
                      </p>
                    </div>

                    {conv.unreadCount > 0 && (
                      <span className="shrink-0 bg-primary text-on-primary rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANEL: Active Chat Thread */}
        <section
          className={`flex-1 flex flex-col bg-surface ${
            !activePartnerId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activePartnerId ? (
            <>
              {/* Chat Header */}
              <div className="p-3 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-lowest">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePartnerId(null);
                      setActiveShopSlug(null);
                      setSearchParams({});
                    }}
                    className="md:hidden p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-lg">arrow_back</span>
                  </button>

                  <img
                    src={currentPartner?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                    alt={currentPartner?.username}
                    className="w-10 h-10 rounded-full object-cover border border-outline-variant/40"
                  />

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-on-surface">
                        {currentPartner?.displayName || currentPartner?.username || 'User'}
                      </span>
                      {currentPartner?.username && (
                        <Link
                          to={`/profile/${currentPartner.username}`}
                          className="text-[11px] text-primary hover:underline"
                        >
                          @{currentPartner.username}
                        </Link>
                      )}
                    </div>
                    <div className="text-[11px] text-on-surface-variant flex items-center gap-2">
                      <span>{currentPartner?.city || 'Indore'}</span>
                      {currentPartner?.isSeller && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700">
                          Seller
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Business Enquiry Context Link */}
                {activeConversation?.isBusinessEnquiry && activeConversation?.shopSlug && (
                  <Link
                    to={`/shop/${activeConversation.shopSlug}`}
                    className="px-3 py-1 rounded-md text-[11px] font-semibold bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 border border-amber-500/30 flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">storefront</span>
                    <span>View Store</span>
                  </Link>
                )}
              </div>

              {/* Business Enquiry Banner */}
              {activeConversation?.isBusinessEnquiry && (
                <div className="px-4 py-2 bg-amber-50 border-b border-amber-200/60 text-xs text-amber-900 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">sell</span>
                    <span className="font-bold">Business Enquiry</span>
                    <span>regarding <strong>{activeConversation.shopName || 'Store'}</strong></span>
                  </div>
                  <Link
                    to={`/shop/${activeConversation.shopSlug}`}
                    className="text-[11px] font-bold text-amber-800 underline hover:opacity-80"
                  >
                    cityclove.com/shop/{activeConversation.shopSlug}
                  </Link>
                </div>
              )}

              {/* Messages Thread */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface-container-lowest/40"
              >
                {isThreadLoading ? (
                  <div className="text-center py-10 text-xs text-on-surface-variant">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12 text-xs text-on-surface-variant space-y-1">
                    <p className="font-bold text-on-surface">No messages yet.</p>
                    <p>Send a message below to start the conversation!</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = String(msg.author?._id || msg.author) === String(user?._id);

                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                            isMe
                              ? 'bg-primary text-on-primary rounded-br-none'
                              : 'bg-surface-container-high text-on-surface rounded-bl-none border border-outline-variant/30'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-on-surface-variant px-1 mt-0.5">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message Input Bar */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-outline-variant/30 bg-surface-container-lowest flex items-center gap-2"
              >
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={
                    activeConversation?.isBusinessEnquiry
                      ? `Reply to business enquiry regarding ${activeConversation.shopName}...`
                      : 'Type a message...'
                  }
                  className="flex-1 rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-xs text-on-surface outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={!messageText.trim() || sendMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50 flex items-center gap-1 shadow-sm"
                >
                  <span>Send</span>
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl mb-3 text-on-surface-variant/50">forum</span>
              <h2 className="text-base font-bold text-on-surface mb-1">Select a Conversation</h2>
              <p className="text-xs max-w-sm mb-4">
                Choose a chat from the left or click "New" to start a direct message with another citizen or store.
              </p>
              <button
                type="button"
                onClick={() => setIsNewChatModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90"
              >
                Start a New Chat
              </button>
            </div>
          )}
        </section>
      </div>

      {/* NEW CHAT MODAL */}
      {isNewChatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">mail</span>
                <span>New Message</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsNewChatModalOpen(false);
                  setUserSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-on-surface-variant">Search Citizen or Seller</label>
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Search by username or name..."
                className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                autoFocus
              />
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-outline-variant/15">
              {isSearching ? (
                <div className="p-4 text-center text-xs text-on-surface-variant">Searching citizens...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-on-surface-variant">
                  {userSearchQuery.length >= 2 ? 'No citizens found matching search' : 'Type at least 2 characters to search'}
                </div>
              ) : (
                searchResults.map((u) => (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => {
                      setActivePartnerId(u._id);
                      setActiveShopSlug(null);
                      setSearchParams({ user: u._id });
                      setIsNewChatModalOpen(false);
                      setUserSearchQuery('');
                      setSearchResults([]);
                    }}
                    className="w-full p-2.5 flex items-center gap-3 hover:bg-surface-container-low text-left rounded-xl transition-colors"
                  >
                    <img
                      src={u.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                      alt={u.username}
                      className="w-9 h-9 rounded-full object-cover border border-outline-variant/40"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-on-surface truncate">
                        {u.displayName || u.username}
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate">
                        @{u.username} · {u.city}
                      </div>
                    </div>
                    {u.isSeller && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700">
                        Seller
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;