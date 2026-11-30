import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import { CITIES } from '../utils/constants';

const PublisherPortal = () => {
  const { user } = useAuthStore();
  const { activeCity } = useUIStore();
  const queryClient = useQueryClient();

  const [city, setCity] = useState(activeCity || CITIES[0]);
  const [content, setContent] = useState('');
  const [link, setLink] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const publishMutation = useMutation({
    mutationFn: (data) => apiClient.post('/publisher/breaking-news', data),
    onSuccess: () => {
      setSuccessMsg(`Breaking news published to ${city}!`);
      setContent('');
      setLink('');
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setTimeout(() => setSuccessMsg(''), 5000);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    publishMutation.mutate({ city, content, link });
  };

  if (!user || (user.role !== 'publisher' && user.role !== 'admin')) {
    return <div className="p-8 text-center text-danger">Access Denied. Publisher Role Required.</div>;
  }

  return (
    <div className="max-w-2xl mx-auto w-full pb-20">
      <div className="mb-8 border-b border-border-default pb-6">
        <h1 className="text-3xl font-black text-white mb-2 flex items-center gap-3">
          📰 Publisher Portal
        </h1>
        <p className="text-text-secondary">Push verified breaking news directly to city feeds.</p>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 rounded-xl bg-live/10 border border-live/30 text-live font-bold text-center animate-pulse">
          ✓ {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 bg-bg-surface border border-border-default rounded-2xl p-6 shadow-xl">
        
        {/* City Select */}
        <div>
          <label className="block text-sm font-bold text-text-secondary mb-2">Target City</label>
          <select 
            value={city} 
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-bg-raised border border-border-subtle rounded-xl px-4 py-3 text-white outline-none focus:border-breaking transition-colors"
          >
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Content */}
        <div>
          <label className="block text-sm font-bold text-text-secondary mb-2">Headline / Alert Text</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="URGENT: Water supply affected in Zone 3..."
            className="w-full bg-bg-raised border border-border-subtle rounded-xl px-4 py-3 text-white outline-none focus:border-breaking transition-colors min-h-[120px] resize-y"
            required
          />
          <p className="text-xs text-text-muted mt-2">Keep it concise. This will trigger a push notification to active users in the city.</p>
        </div>

        {/* Link */}
        <div>
          <label className="block text-sm font-bold text-text-secondary mb-2">Reference Link (Optional)</label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://news-source.com/article"
            className="input"
          />
        </div>

        <button 
          type="submit" 
          disabled={!content.trim() || publishMutation.isPending}
          className="w-full py-4 rounded-xl text-white font-black text-lg bg-breaking hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,59,48,0.3)]"
        >
          {publishMutation.isPending ? 'Publishing...' : '🚨 Publish Breaking News'}
        </button>

      </form>

      <div className="mt-8 p-6 bg-bg-raised rounded-2xl border border-border-subtle">
        <h3 className="text-white font-bold mb-2 flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent-blue"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          Guidelines
        </h3>
        <ul className="list-disc list-inside text-sm text-text-secondary space-y-2">
          <li>Ensure facts are verified before publishing.</li>
          <li>Breaking news cannot be deleted once pushed to feeds.</li>
          <li>Misuse of this portal will result in immediate revocation of publisher access.</li>
        </ul>
      </div>

    </div>
  );
};

export default PublisherPortal;
