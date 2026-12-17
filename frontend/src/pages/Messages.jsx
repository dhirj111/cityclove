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
  const [inboxSearch, setInboxSearch] = useState('');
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
    if (filterTab === 'business' && !c.isBusinessEnquiry) return false;
    if (filterTab === 'direct' && c.isBusinessEnquiry) return false;
    if (inboxSearch.trim()) {
      const q = inboxSearch.toLowerCase();
      const name = (c.partner?.displayName || c.partner?.username || '').toLowerCase();
      const shop = (c.shopName || c.shopSlug || '').toLowerCase();
      const msg = (c.lastMessage?.content || '').toLowerCase();
      return name.includes(q) || shop.includes(q) || msg.includes(q);
    }
    return true;
  });

  const businessCount = conversations.filter((c) => c.isBusinessEnquiry).length;

  return (
    <div className="w-full h-[calc(100dvh-148px)] md:h-[calc(100dvh-64px)] flex flex-col md:flex-row bg-light-surface-container-lowest overflow-hidden">
      {/* LEFT PANEL: Cardless Conversation List */}
      <aside
        className={`w-full md:w-[320px] lg:w-[340px] md:border-r md:border-light-outline-variant/60 flex flex-col bg-light-surface-container-lowest shrink-0 h-full ${
          activePartnerId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Inbox Title, Compose & Filter Controls */}
        <section className="px-gutter-md pt-gutter-md pb-gutter-12 border-b border-light-outline-variant/60 flex flex-col gap-gutter-12 shrink-0">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-headline-md text-light-on-surface truncate">Inbox &amp; Chats</h1>
              <p className="font-label text-label-md text-light-on-surface-variant truncate">
                Direct messages and store inquiries
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsNewChatModalOpen(true)}
              aria-label="Start a new chat"
              title="Start a new chat"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-light-primary text-light-on-primary transition duration-tap-feedback ease-tap-feedback hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary shrink-0"
            >
              <span
                className="material-symbols-outlined text-title-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                edit_square
              </span>
            </button>
          </div>

          {/* Inline Search */}
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-gutter-12 pointer-events-none"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              search
            </span>
            <label htmlFor="inbox-search" className="sr-only">
              Search messages or stores
            </label>
            <input
              id="inbox-search"
              type="search"
              value={inboxSearch}
              onChange={(e) => setInboxSearch(e.target.value)}
              placeholder="Search neighbors or storefronts..."
              className="w-full min-h-[44px] pl-10 pr-gutter-md rounded-full bg-light-surface-container-low border border-light-outline-variant/40 font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </div>

          {/* Filter Tabs: All / Direct / Enquiries */}
          <div
            role="tablist"
            aria-label="Message filters"
            className="grid grid-cols-3 p-gutter-xs rounded-full bg-light-surface-container-low gap-gutter-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'all'}
              onClick={() => setFilterTab('all')}
              className={`min-h-[36px] px-gutter-sm rounded-full font-label text-label-md transition duration-tab-switch ease-tab-switch active:scale-95 ${
                filterTab === 'all'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              All (<span className="tabular-nums">{conversations.length}</span>)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'direct'}
              onClick={() => setFilterTab('direct')}
              className={`min-h-[36px] px-gutter-sm rounded-full font-label text-label-md transition duration-tab-switch ease-tab-switch active:scale-95 ${
                filterTab === 'direct'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Direct
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'business'}
              onClick={() => setFilterTab('business')}
              className={`inline-flex items-center justify-center gap-gutter-xs min-h-[36px] px-gutter-sm rounded-full font-label text-label-md transition duration-tab-switch ease-tab-switch active:scale-95 ${
                filterTab === 'business'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span
                className="material-symbols-outlined text-title-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                storefront
              </span>
              <span>Enquiries</span>
              {businessCount > 0 && filterTab !== 'business' && (
                <span className="text-[10px] font-bold tabular-nums opacity-80">({businessCount})</span>
              )}
            </button>
          </div>
        </section>

        {/* Conversation List Scroll */}
        <section aria-label="Conversations" className="flex-1 overflow-y-auto flex flex-col">
          {isConvsLoading ? (
            <div className="p-gutter-lg text-center font-label text-label-md text-light-on-surface-variant">
              Loading conversations...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container-low text-light-primary">
                <span className="material-symbols-outlined text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }}>
                  inbox
                </span>
              </span>
              <div className="font-title text-title-md text-light-on-surface">No conversations yet</div>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
                Start a new chat or send an enquiry from any store page.
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected =
                String(conv.partner?._id) === String(activePartnerId) &&
                (activeShopSlug ? conv.shopSlug === activeShopSlug : true);
              const hasUnread = conv.unreadCount > 0;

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
                  className={`w-full text-left px-gutter-md py-gutter-12 border-b border-light-outline-variant/50 flex items-center gap-gutter-12 transition duration-tap-feedback ease-tap-feedback hover:bg-light-surface-container-low active:scale-[0.99] ${
                    isSelected
                      ? 'bg-light-secondary-container/30 border-l-4 border-l-light-primary'
                      : hasUnread
                      ? 'bg-light-secondary-container/20'
                      : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={conv.partner?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                      alt={conv.partner?.username}
                      className={`w-12 h-12 rounded-full object-cover ${
                        hasUnread
                          ? 'ring-2 ring-light-primary/30'
                          : 'border border-light-outline-variant/60'
                      }`}
                    />
                    {conv.partner?.isSeller && (
                      <span
                        className="absolute -bottom-gutter-xs -right-gutter-xs inline-flex items-center justify-center w-5 h-5 rounded-full bg-light-primary text-light-on-primary ring-2 ring-light-surface-container-lowest"
                        title="Verified Seller"
                      >
                        <span
                          className="material-symbols-outlined text-label-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          storefront
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-xs min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface truncate">
                          {conv.partner?.displayName || conv.partner?.username}
                        </h2>
                        {conv.isBusinessEnquiry && (
                          <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm shrink-0 max-w-[110px] truncate">
                            {conv.shopName || conv.shopSlug || 'Enquiry'}
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-label text-label-md tabular-nums shrink-0 ${
                          hasUnread ? 'text-light-primary' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {formatRelativeTime(conv.updatedAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-gutter-sm">
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {conv.lastMessage?.content || 'No messages'}
                      </p>
                      {hasUnread && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </section>
      </aside>

      {/* RIGHT PANEL: Active Chat Thread */}
      <section
        className={`flex-1 flex flex-col bg-light-surface-container-lowest h-full min-w-0 ${
          !activePartnerId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {activePartnerId ? (
          <>
            {/* Chat Header */}
            <div className="px-gutter-md py-gutter-12 border-b border-light-outline-variant/60 flex items-center justify-between bg-light-surface-container-lowest">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActivePartnerId(null);
                    setActiveShopSlug(null);
                    setSearchParams({});
                  }}
                  className="md:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full hover:bg-light-surface-container-low text-light-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-title-lg">arrow_back</span>
                </button>

                <img
                  src={currentPartner?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                  alt={currentPartner?.username}
                  className="w-10 h-10 rounded-full object-cover border border-light-outline-variant/60 shrink-0"
                />

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-title text-title-sm text-light-on-surface truncate">
                      {currentPartner?.displayName || currentPartner?.username || 'User'}
                    </span>
                    {currentPartner?.username && (
                      <Link
                        to={`/profile/${currentPartner.username}`}
                        className="font-label text-label-sm text-light-primary hover:underline shrink-0"
                      >
                        @{currentPartner.username}
                      </Link>
                    )}
                  </div>
                  <div className="font-label text-label-sm text-light-on-surface-variant flex items-center gap-2">
                    <span>{currentPartner?.city || 'Indore'}</span>
                    {currentPartner?.isSeller && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-light-secondary-container/70 text-light-on-secondary-container">
                        Seller
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {activeConversation?.isBusinessEnquiry && activeConversation?.shopSlug && (
                <Link
                  to={`/shop/${activeConversation.shopSlug}`}
                  className="inline-flex items-center gap-1 px-gutter-12 min-h-[36px] rounded-full text-label-md font-label bg-light-secondary-container/70 text-light-on-secondary-container hover:opacity-90 shrink-0"
                >
                  <span className="material-symbols-outlined text-title-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                    storefront
                  </span>
                  <span>View Store</span>
                </Link>
              )}
            </div>

            {/* Business Enquiry Banner */}
            {activeConversation?.isBusinessEnquiry && (
              <div className="px-gutter-md py-gutter-sm bg-light-secondary-container/25 border-b border-light-outline-variant/50 text-xs text-light-on-surface flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="material-symbols-outlined text-title-sm text-light-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                    storefront
                  </span>
                  <span className="font-label font-semibold">Store Enquiry:</span>
                  <strong className="truncate">{activeConversation.shopName || 'Store'}</strong>
                </div>
                <Link
                  to={`/shop/${activeConversation.shopSlug}`}
                  className="font-label text-label-sm text-light-primary underline hover:opacity-80 shrink-0"
                >
                  cityclove.com/shop/{activeConversation.shopSlug}
                </Link>
              </div>
            )}

            {/* Messages Thread */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-gutter-md space-y-3 bg-light-background/40"
            >
              {isThreadLoading ? (
                <div className="text-center py-10 font-label text-label-md text-light-on-surface-variant">
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 font-body text-body-sm text-light-on-surface-variant space-y-1">
                  <p className="font-title text-title-sm text-light-on-surface">No messages yet.</p>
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
                        className={`max-w-[78%] px-gutter-md py-2.5 rounded-md font-body text-body-sm ${
                          isMe
                            ? 'bg-light-primary text-light-on-primary rounded-br-xs'
                            : 'bg-light-surface-container-lowest text-light-on-surface rounded-bl-xs border border-light-outline-variant/60'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="font-label text-[10px] text-light-on-surface-variant px-1 mt-0.5 tabular-nums">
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
              className="p-gutter-12 border-t border-light-outline-variant/60 bg-light-surface-container-lowest flex items-center gap-gutter-sm"
            >
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={
                  activeConversation?.isBusinessEnquiry
                    ? `Reply regarding ${activeConversation.shopName}...`
                    : 'Type a message...'
                }
                className="flex-1 min-h-[44px] rounded-full border border-light-outline-variant/60 bg-light-surface-container-low px-gutter-md font-body text-body-sm text-light-on-surface placeholder:text-light-outline outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <button
                type="submit"
                disabled={!messageText.trim() || sendMutation.isPending}
                className="min-h-[44px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 active:scale-95 transition"
              >
                <span>Send</span>
                <span className="material-symbols-outlined text-title-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                  send
                </span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-gutter-lg text-center text-light-on-surface-variant gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-surface-container-low text-light-primary">
              <span className="material-symbols-outlined text-headline-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                forum
              </span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface">Select a Conversation</h2>
            <p className="font-body text-body-sm max-w-sm mb-2">
              Choose a chat from the left or start a direct message with another citizen or store.
            </p>
            <button
              type="button"
              onClick={() => setIsNewChatModalOpen(true)}
              className="min-h-[42px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 active:scale-95 transition"
            >
              Start a New Chat
            </button>
          </div>
        )}
      </section>

      {/* NEW CHAT MODAL */}
      {isNewChatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-light-outline-variant/40 pb-3">
              <h3 className="font-title text-title-md text-light-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-title-lg text-light-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                  mail
                </span>
                <span>New Message</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsNewChatModalOpen(false);
                  setUserSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1.5 rounded-full hover:bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-md text-light-on-surface-variant">Search Citizen or Seller</label>
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Search by username or name..."
                className="w-full min-h-[42px] rounded-full border border-light-outline-variant/60 bg-light-surface-container-low px-gutter-md font-body text-body-sm text-light-on-surface outline-none focus:border-light-primary"
                autoFocus
              />
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-light-outline-variant/30">
              {isSearching ? (
                <div className="p-4 text-center font-label text-label-md text-light-on-surface-variant">Searching citizens...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-center font-body text-body-sm text-light-on-surface-variant">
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
                    className="w-full p-2.5 flex items-center gap-3 hover:bg-light-surface-container-low text-left rounded-md transition-colors"
                  >
                    <img
                      src={u.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                      alt={u.username}
                      className="w-9 h-9 rounded-full object-cover border border-light-outline-variant/60"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-title text-title-sm text-light-on-surface truncate">
                        {u.displayName || u.username}
                      </div>
                      <div className="font-label text-label-sm text-light-on-surface-variant truncate">
                        @{u.username} · {u.city}
                      </div>
                    </div>
                    {u.isSeller && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-light-secondary-container/70 text-light-on-secondary-container">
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