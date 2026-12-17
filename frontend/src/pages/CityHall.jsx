import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import { getSocket } from '../api/socket';

const CityHall = () => {
  const { user, isAuthenticated } = useAuthStore();
  const { activeCity } = useUIStore();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeUsers, setActiveUsers] = useState(0);
  const [typingUsers, setTypingUsers] = useState(new Set());
  
  const scrollRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch history
  const { data: historyData, isLoading } = useQuery({
    queryKey: ['messages', activeCity, 'cityhall'],
    queryFn: async () => {
      const res = await apiClient.get(`/messages/${activeCity}`, { params: { limit: 50 } });
      return res.data;
    },
    enabled: !!activeCity && isAuthenticated,
  });

  useEffect(() => {
    if (historyData?.messages) {
      setMessages([...historyData.messages].reverse());
      setTimeout(() => scrollToBottom(), 100);
    }
  }, [historyData]);

  // Socket setup
  useEffect(() => {
    if (!isAuthenticated || !activeCity) return;
    
    const socket = getSocket();
    socket.emit('chat:join', { city: activeCity });

    const handleMessage = (msg) => {
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    };

    const handleActiveUsers = (count) => setActiveUsers(count);
    
    const handleTyping = ({ username }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.add(username);
        return next;
      });
    };

    const handleStopTyping = ({ username }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.delete(username);
        return next;
      });
    };

    socket.on('chat:message', handleMessage);
    socket.on('city:activeUsers', handleActiveUsers);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:stopTyping', handleStopTyping);

    return () => {
      socket.off('chat:message', handleMessage);
      socket.off('city:activeUsers', handleActiveUsers);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:stopTyping', handleStopTyping);
      socket.emit('chat:leave', { city: activeCity });
    };
  }, [isAuthenticated, activeCity]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    const socket = getSocket();
    socket.emit('chat:typing', { city: activeCity });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('chat:stopTyping', { city: activeCity });
    }, 2000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !isAuthenticated) return;
    
    const messageContent = newMessage.trim();
    setNewMessage('');
    
    const socket = getSocket();
    socket.emit('chat:stopTyping', { city: activeCity });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      await apiClient.post(`/messages/${activeCity}`, {
        content: messageContent,
        isAnonymous: false
      });
    } catch (err) {
      console.error('Failed to send message', err);
      // Optional: add a toast notification for error
    }
  };

  if (!isAuthenticated) {
    return <div className="p-8 text-center text-on-surface-variant pt-20">Please log in to join City Hall.</div>;
  }

  if (!activeCity) {
    return <div className="p-8 text-center text-on-surface-variant pt-20">Select a city to enter City Hall.</div>;
  }

  return (
    <div className="w-full flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-80px)]">
      
      {/* Main Content: Chat Canvas */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-margin-mobile md:px-margin-desktop max-w-3xl mx-auto w-full no-scrollbar flex flex-col gap-6 pt-6 pb-32"
      >
        {/* Context Header */}
        <div className="text-center mb-4">
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface tracking-tight">
            Welcome to {activeCity} City Hall
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-2 max-w-lg mx-auto">
            This is the live public square. Everyone in {activeCity} is here. Be respectful and keep it local.
          </p>
          <div className="inline-flex items-center justify-center gap-2 mt-4 bg-primary-container text-on-primary-container px-3.5 py-1.5 rounded-lg border border-primary/20">
            <span className="material-symbols-outlined text-[16px]">gavel</span>
            <span className="font-label-md text-xs font-semibold">Community Guidelines Apply</span>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center p-4 text-primary animate-pulse">Loading history...</div>
        ) : messages.length === 0 ? (
          <div className="text-center p-4 text-on-surface-variant">No messages yet. Say hello!</div>
        ) : (
          <div className="flex flex-col gap-5">
            {messages.map((msg, idx) => {
              const sender = msg.author || msg.sender;
              const isMine = sender?._id && user?._id && String(sender._id) === String(user._id);
              const timeLabel = msg.createdAt
                ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '';

              if (msg.type === 'system') {
                return (
                  <div key={idx} className="flex justify-center w-full my-2">
                    <div className="bg-surface-container-low px-4 py-1.5 rounded-full border border-surface-variant shadow-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">info</span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">{msg.content}</span>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg._id || idx} className={`flex gap-3 w-full max-w-[85%] ${isMine ? 'self-end flex-row-reverse' : 'self-start'}`}>
                  {!isMine && (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-surface-variant shrink-0 mt-1 shadow-sm">
                      <img alt="Avatar" className="w-full h-full object-cover" src={sender?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=anon'} />
                    </div>
                  )}

                  <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div className="font-label-sm text-[11px] text-on-surface-variant mb-1 px-1 flex items-center gap-1.5">
                      {!isMine && (
                        <>
                          <span className="font-bold text-on-surface">
                            {sender?.displayName || sender?.username || 'Citizen'}
                          </span>
                          {sender?.role === 'publisher' && (
                            <span className="material-symbols-outlined text-[14px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                          )}
                        </>
                      )}
                      {timeLabel && (
                        <span className="text-[10px] text-on-surface-variant/80 tabular-nums">
                          {!isMine ? `· ${timeLabel}` : timeLabel}
                        </span>
                      )}
                    </div>

                    <div className={`px-4 py-3 shadow-sm ${
                      isMine
                        ? 'bg-primary text-on-primary rounded-[20px] rounded-tr-sm'
                        : 'bg-surface-container-lowest text-on-surface border border-outline-variant/30 rounded-[20px] rounded-tl-sm'
                    }`}>
                      <p className="font-body-md text-[15px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Docked Chat Composer */}
      <div className="fixed bottom-[72px] md:bottom-0 left-0 right-0 bg-surface/90 backdrop-blur-xl border-t border-surface-variant p-3 z-40">
        <div className="max-w-3xl mx-auto w-full relative">
          
          {/* Typing Indicator */}
          {typingUsers.size > 0 && (
            <div className="absolute -top-8 left-2 flex items-center gap-2 bg-surface-container px-3 py-1 rounded-full shadow-sm">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {Array.from(typingUsers).slice(0,2).join(', ')} {typingUsers.size > 2 ? 'and others are' : 'is'} typing...
              </span>
            </div>
          )}

          <form onSubmit={handleSend} className="relative flex items-center bg-surface-container-lowest border border-outline-variant rounded-xl p-1.5 pl-4 shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <input 
              type="text" 
              value={newMessage}
              onChange={handleInputChange}
              placeholder={`Message ${activeCity} Hall...`}
              className="flex-1 bg-transparent border-none outline-none font-body-md text-body-md text-on-surface placeholder-on-surface-variant"
            />
            
            <button 
              type="submit" 
              disabled={!newMessage.trim()}
              className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center disabled:opacity-50 disabled:bg-surface-variant disabled:text-on-surface-variant transition-colors ml-2 shrink-0 active:scale-95"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px', fontVariationSettings: "'FILL' 1" }}>send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CityHall;
