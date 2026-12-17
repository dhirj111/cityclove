import React, { useState, useEffect } from 'react';
import { CITIES_DATA } from '../../data/strategicReportData';

const MOCKUP_MODES = [
  { id: 'pulse', label: 'City Pulse', icon: 'sensors' },
  { id: 'map', label: 'Ward Map', icon: 'map' },
  { id: 'identity', label: 'Dual Identity', icon: 'shield_person' },
];

const LiveCityMockup = ({ selectedCity = 'Indore', onQuickJoin }) => {
  const [mode, setMode] = useState('pulse');
  const [votedIdx, setVotedIdx] = useState(0);
  const [isAnonymousView, setIsAnonymousView] = useState(false);
  const [activePinIdx, setActivePinIdx] = useState(0);

  const cityInfo = CITIES_DATA.find((c) => c.id === selectedCity) || CITIES_DATA[0];

  useEffect(() => {
    setVotedIdx(0);
    setActivePinIdx(0);
  }, [selectedCity]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActivePinIdx((prev) => (prev + 1) % 3);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const pollWeights = [
    [54, 31, 15],
    [41, 44, 15],
    [40, 29, 31],
  ][votedIdx];

  return (
    <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/70 shadow-[0_20px_50px_rgba(14,21,17,0.08)] overflow-hidden flex flex-col">
      {/* Browser / App Window Chrome */}
      <div className="px-4 py-2.5 bg-dark-surface-container-lowest text-dark-on-surface flex items-center justify-between gap-3 border-b border-dark-outline-variant/40">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-light-error-container/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-clover/85" />
          </div>
          <span className="font-mono text-[11px] text-dark-on-surface-variant truncate ml-1">
            cityclove.com/{cityInfo.id.toLowerCase()} · {cityInfo.activeWards} wards synced
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-label text-[11px] text-dark-primary shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-clover animate-pulse" />
          <span>Live Pulse</span>
        </span>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="px-3 py-2 bg-light-surface-container-low border-b border-light-outline-variant/50 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1" role="tablist" aria-label="Interactive app preview">
          {MOCKUP_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">{m.icon}</span>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline font-label text-[11px] text-light-on-surface-variant shrink-0">
          Interactive preview
        </span>
      </div>

      {/* Preview Body */}
      <div className="p-4 bg-light-surface-container-lowest min-h-[300px] flex flex-col justify-between gap-3">
        {mode === 'pulse' && (
          <div className="flex flex-col gap-3 animate-fadeIn">
            {/* Breaking Municipal News Card */}
            <div className="p-3.5 rounded-lg bg-light-error-container/25 border border-light-error/25 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-light-error text-light-on-error font-label text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-light-on-error" />
                  Breaking News
                </span>
                <span className="font-body text-[11px] text-light-on-surface-variant">
                  {cityInfo.breakingSource}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface leading-snug">
                {cityInfo.breakingHeadline}
              </p>
            </div>

            {/* Interactive Live City Poll */}
            <div className="p-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-primary">
                  {cityInfo.id} Civic Poll · Tap to test vote
                </span>
                <span className="font-label text-[11px] text-light-on-surface-variant tabular-nums">
                  1,284 local votes
                </span>
              </div>
              <p className="font-headline text-title-sm text-light-on-surface leading-snug">
                {cityInfo.pollQuestion}
              </p>
              <div className="flex flex-col gap-1.5">
                {cityInfo.pollOptions.map((opt, idx) => {
                  const selected = votedIdx === idx;
                  const pct = pollWeights[idx];
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setVotedIdx(idx)}
                      className={`relative w-full text-left px-3 py-2 rounded-md border overflow-hidden transition-colors flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-light-primary bg-light-primary-container/15 text-light-on-surface'
                          : 'border-light-outline-variant/50 bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary/40'
                      }`}
                    >
                      <span
                        className="absolute inset-y-0 left-0 bg-brand-clover/15 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative font-body text-body-sm font-medium">{opt}</span>
                      <span className="relative font-label text-label-md text-light-primary tabular-nums">
                        {pct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Citizen Discussion Preview */}
            <div className="flex items-start gap-2.5 pt-1 border-t border-light-outline-variant/40">
              <div className="w-8 h-8 rounded-full bg-dark-surface-container-lowest text-dark-primary flex items-center justify-center font-headline text-label-md shrink-0">
                {cityInfo.discussionAuthor.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-headline text-label-md text-light-on-surface">
                    {cityInfo.discussionAuthor}
                  </span>
                  <span className="font-body text-[11px] text-light-on-surface-variant">
                    {cityInfo.discussionHandle}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 line-clamp-2">
                  {cityInfo.discussionSnippet}
                </p>
              </div>
            </div>
          </div>
        )}

        {mode === 'map' && (
          <div className="flex flex-col gap-3">
            {/* Simulated Dark Emerald Ward Radar Canvas */}
            <div className="relative h-48 rounded-lg bg-dark-surface-container-lowest border border-dark-outline-variant/60 overflow-hidden p-3 flex flex-col justify-between">
              {/* Subtle Coordinate Grid */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #4EDEA3 1px, transparent 1px), linear-gradient(to bottom, #4EDEA3 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              <div className="relative flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-dark-surface-container-high/90 border border-dark-outline-variant text-dark-primary font-label text-[11px]">
                  {cityInfo.id} Satellite · {cityInfo.activeWards} Wards
                </span>
                <span className="px-2 py-0.5 rounded-full bg-dark-surface-container-high text-dark-on-surface-variant font-mono text-[10px]">
                  Ward Telemetry Active
                </span>
              </div>

              {/* Three Animated Ward Spotlight Pins */}
              <div className="relative grid grid-cols-3 gap-2 my-auto">
                {[
                  { ward: 'W19', title: 'Breaking', text: cityInfo.breakingHeadline.slice(0, 34) + '…' },
                  { ward: 'W42', title: cityInfo.shopSample.category, text: cityInfo.shopSample.name },
                  { ward: 'W12', title: 'City Hall', text: `${cityInfo.liveRoom} live chat` },
                ].map((pin, i) => {
                  const active = activePinIdx === i;
                  return (
                    <button
                      key={pin.ward}
                      type="button"
                      onClick={() => setActivePinIdx(i)}
                      className={`text-left p-2 rounded-lg border transition-all duration-300 ${
                        active
                          ? 'bg-dark-primary-container/25 border-dark-primary text-dark-on-surface shadow-[0_0_16px_rgba(78,222,163,0.28)] -translate-y-0.5'
                          : 'bg-dark-surface-container/80 border-dark-outline-variant/60 text-dark-on-surface-variant hover:border-dark-primary/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-mono text-[10px] font-bold text-dark-primary">
                          {pin.ward}
                        </span>
                        <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-brand-clover animate-pulse' : 'bg-dark-outline'}`} />
                      </div>
                      <div className="font-headline text-[11px] font-semibold truncate text-dark-on-surface">
                        {pin.title}
                      </div>
                      <div className="font-body text-[10px] text-dark-on-surface-variant truncate">
                        {pin.text}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center justify-between text-[11px] text-dark-on-surface-variant">
                <span>Sequential GPS story pills cycle every 3s</span>
                <span className="text-dark-primary font-label">Direct Map Discovery</span>
              </div>
            </div>

            {/* Verified Hyperlocal Storefront Card */}
            <div className="p-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[11px]">
                    {cityInfo.shopSample.category}
                  </span>
                  <span className="font-body text-[11px] text-light-on-surface-variant truncate">
                    {cityInfo.shopSample.ward}
                  </span>
                </div>
                <div className="font-headline text-title-sm text-light-on-surface truncate">
                  {cityInfo.shopSample.name}
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {cityInfo.shopSample.item} · cityclove.com/shop/{cityInfo.shopSample.slug}
                </div>
              </div>
              <button
                type="button"
                onClick={onQuickJoin}
                className="px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0 hover:opacity-95 transition-opacity"
              >
                Explore
              </button>
            </div>
          </div>
        )}

        {mode === 'identity' && (
          <div className="flex flex-col gap-3">
            {/* Dual Identity Interactive Switch */}
            <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50">
              <div>
                <div className="font-headline text-title-sm text-light-on-surface">
                  Dual Identity Layer
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant">
                  Switch public mode without losing private KYC verification
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAnonymousView((v) => !v)}
                className={`px-3 py-1.5 rounded-full font-label text-label-md border transition-colors shrink-0 ${
                  isAnonymousView
                    ? 'bg-dark-surface-container-lowest text-dark-primary border-dark-outline-variant'
                    : 'bg-light-primary text-light-on-primary border-light-primary'
                }`}
              >
                {isAnonymousView ? 'Anonymous Public' : 'Verified Profile'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Private Identity Vault */}
              <div className="p-3 rounded-lg bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant/70 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-dark-primary font-label text-[11px]">
                  <span className="material-symbols-outlined text-[15px]">lock</span>
                  <span>Private Vault (Encrypted)</span>
                </div>
                <div className="font-headline text-title-sm">Verified Resident · {cityInfo.id}</div>
                <p className="font-body text-[11px] text-dark-on-surface-variant">
                  Stops multi-account spam & anonymous abuse while shielding civic whistleblowers.
                </p>
              </div>

              {/* Public Persona */}
              <div className="p-3 rounded-lg bg-light-secondary-container/45 border border-light-primary/30 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-light-primary font-label text-[11px]">
                  <span className="material-symbols-outlined text-[15px]">
                    {isAnonymousView ? 'visibility_off' : 'verified_user'}
                  </span>
                  <span>Public Facing Persona</span>
                </div>
                <div className="font-headline text-title-sm text-light-on-surface">
                  {isAnonymousView
                    ? `Anonymous ${cityInfo.id} Citizen`
                    : cityInfo.discussionHandle}
                </div>
                <p className="font-body text-[11px] text-light-on-surface-variant">
                  Trust Score 88 · Helpful Contributor & Verified Citizen
                </p>
              </div>
            </div>

            {/* News Portal Coupon Loop Preview */}
            <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">redeem</span>
                </div>
                <div className="min-w-0">
                  <div className="font-headline text-label-lg text-light-on-surface truncate">
                    {cityInfo.couponSample.reward} · {cityInfo.couponSample.sponsor}
                  </div>
                  <div className="font-body text-[11px] text-light-on-surface-variant truncate">
                    {cityInfo.couponSample.reason}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveCityMockup;
