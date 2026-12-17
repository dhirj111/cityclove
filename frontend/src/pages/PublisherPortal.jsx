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
    return <div className="p-8 text-center text-error font-semibold">Access Denied. Publisher Role Required.</div>;
  }

  return (
    <div className="max-w-2xl mx-auto w-full pb-20 px-4 sm:px-0">
      <div className="mb-6 border-b border-outline-variant/40 pb-4">
        <h1 className="text-2xl font-bold text-on-surface mb-1 flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[26px] text-primary">newspaper</span>
          <span>Publisher Portal</span>
        </h1>
        <p className="text-sm text-on-surface-variant">Push verified breaking news directly to city feeds.</p>
      </div>

      {successMsg && (
        <div className="mb-6 p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 font-semibold text-sm flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-5 sm:p-6 shadow-sm">
        {/* City Select */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Target City</label>
          <select 
            value={city} 
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
          >
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Content */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Headline / Alert Text</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="URGENT: Water supply affected in Zone 3..."
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary min-h-[120px] resize-y"
            required
          />
          <p className="text-xs text-on-surface-variant mt-1.5">Keep it concise. This will trigger a push notification to active users in the city.</p>
        </div>

        {/* Link */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Reference Link (Optional)</label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://news-source.com/article"
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
          />
        </div>

        <button 
          type="submit" 
          disabled={!content.trim() || publishMutation.isPending}
          className="w-full py-3 rounded-lg text-white font-semibold text-sm bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">campaign</span>
          <span>{publishMutation.isPending ? 'Publishing...' : 'Publish Breaking News'}</span>
        </button>
      </form>

      <div className="mt-6 p-5 bg-surface-container-low rounded-xl border border-outline-variant/40">
        <h3 className="text-on-surface font-semibold text-sm mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-primary">info</span>
          <span>Guidelines</span>
        </h3>
        <ul className="list-disc list-inside text-xs text-on-surface-variant space-y-1.5">
          <li>Ensure facts are verified before publishing.</li>
          <li>Breaking news cannot be deleted once pushed to feeds.</li>
          <li>Misuse of this portal will result in immediate revocation of publisher access.</li>
        </ul>
      </div>
    </div>
  );
};

export default PublisherPortal;
