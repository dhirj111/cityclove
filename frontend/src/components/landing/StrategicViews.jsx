import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ORIGINAL_ACTIVITIES,
  FRAGMENTATION_CHANNELS,
  INFRASTRUCTURE_LAYERS,
  CORE_DIFFERENTIATORS,
  GTM_PHASES,
  NEWS_PARTNERSHIP_LOOP,
  RISK_MITIGATIONS,
  TRUST_BADGES,
  INVESTOR_PILLARS,
  CITIES_DATA,
} from '../../data/strategicReportData';

const SectionActionFooter = ({ selectedCity, onGoAuth }) => (
  <div className="mt-10 p-6 md:p-8 rounded-xl bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant/60 flex flex-col md:flex-row md:items-center justify-between gap-6">
    <div className="max-w-xl">
      <div className="font-label text-label-md text-dark-primary mb-1">
        Live in {selectedCity} · cityclove.com
      </div>
      <h3 className="font-headline text-headline-md text-dark-on-surface">
        Open CityClove and feel the live pulse of {selectedCity}
      </h3>
      <p className="font-body text-body-sm text-dark-on-surface-variant mt-1.5">
        Sign in with Gmail, Email OTP, or enter instantly with the Demo account to test the live feed, satellite ward map, City Hall chat, and digital storefronts.
      </p>
    </div>
    <div className="flex flex-wrap items-center gap-3 shrink-0">
      <button
        type="button"
        onClick={() => onGoAuth('login')}
        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-dark-primary text-dark-on-primary font-label text-label-lg hover:opacity-95 active:scale-95 transition"
      >
        <span>Enter {selectedCity}</span>
        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
      </button>
      <button
        type="button"
        onClick={() => onGoAuth('signup')}
        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-bright transition"
      >
        <span>Create Account</span>
      </button>
    </div>
  </div>
);

export const IdeaView = ({ selectedCity, onGoAuth }) => {
  const [selectedDiff, setSelectedDiff] = useState(0);
  const diff = CORE_DIFFERENTIATORS[selectedDiff];

  return (
    <div className="flex flex-col gap-10">
      {/* Editorial Hero Header with Morning Square Artwork */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 shadow-sm">
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
            <span>Strategic Thesis · Report Sections 1–4</span>
          </div>
          <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight text-light-on-surface leading-tight">
            The social and discussion infrastructure for cities.
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
            City communication today is scattered across noisy Instagram comment threads, WhatsApp forwards, aging Facebook groups, Telegram broadcasts, and niche subreddits. CityClove replaces fragmentation with one real-time digital layer organized natively around city wards, local news, and everyday neighborhood life.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {ORIGINAL_ACTIVITIES.map((act) => (
              <span
                key={act.label}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant/50 font-label text-label-sm text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[15px] text-light-primary">
                  {act.icon}
                </span>
                <span>{act.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-light-outline-variant/50 bg-light-surface-container-low">
          <img
            src="/images/cityclove-square-hero.jpg"
            alt="Sunlit urban neighborhood square with citizens reading morning news, cyclists, and fresh local produce stands"
            className="w-full h-64 md:h-80 object-cover"
          />
        </div>
      </div>

      {/* Evolution & Fragmentation vs Unified Digital Layer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 flex flex-col gap-4">
          <div>
            <span className="font-label text-label-md text-light-error">The Fragmentation Problem</span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
              Why existing city channels fail
            </h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {FRAGMENTATION_CHANNELS.map((item) => (
              <div
                key={item.platform}
                className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant/40 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-[17px] text-light-error shrink-0 mt-0.5">
                  splitscreen
                </span>
                <div className="min-w-0">
                  <div className="font-headline text-title-sm text-light-on-surface">
                    {item.platform}
                  </div>
                  <div className="font-body text-body-sm text-light-on-surface-variant">
                    {item.limit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 flex flex-col justify-between gap-5">
          <div>
            <span className="font-label text-label-md text-light-primary">
              Strategic Evolution · Solving Wedge First
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
              Start with local news discourse, expand into every city layer
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Instead of launching as another bloated all-in-one social app, CityClove answers one sharpest daily question first: <strong className="text-light-on-surface font-semibold">Where does city conversation happen online right now?</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INFRASTRUCTURE_LAYERS.map((layer) => (
              <div
                key={layer.title}
                className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">{layer.icon}</span>
                </div>
                <h3 className="font-headline text-title-sm text-light-on-surface">
                  {layer.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">
                  {layer.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Core Differentiation Pillars (Interactive Switcher) */}
      <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <span className="font-label text-label-md text-light-primary">Section 4 · Core Differentiation</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
              Four architectural moats built around the city
            </h2>
          </div>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
          >
            <span>See 3-Phase Rollout Plans</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CORE_DIFFERENTIATORS.map((item, idx) => {
              const active = selectedDiff === idx;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setSelectedDiff(idx)}
                  className={`text-left p-4 rounded-xl border transition-all flex flex-col gap-2 ${
                    active
                      ? 'bg-light-primary text-light-on-primary border-light-primary shadow-md'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant/50 hover:border-light-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono text-label-md px-2 py-0.5 rounded-md ${
                        active
                          ? 'bg-light-on-primary/15 text-light-on-primary'
                          : 'bg-light-surface-container-high text-light-primary'
                      }`}
                    >
                      Pillar {item.code}
                    </span>
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  </div>
                  <div className="font-headline text-title-md leading-snug">{item.title}</div>
                  <p
                    className={`font-body text-body-sm ${
                      active ? 'text-light-on-primary/90' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {item.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-6 rounded-xl bg-dark-surface-container-lowest text-dark-on-surface p-6 border border-dark-outline-variant/60 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-label-md text-dark-primary">
                Architecture Deep-Dive · {diff.code}
              </span>
              <span className="material-symbols-outlined text-[24px] text-dark-primary">
                {diff.icon}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-headline-md text-dark-on-surface">
                {diff.title}
              </h3>
              <p className="font-body text-body-lg text-dark-on-surface leading-relaxed">
                {diff.summary}
              </p>
              <p className="font-body text-body-md text-dark-on-surface-variant leading-relaxed pt-2 border-t border-dark-outline-variant/40">
                {diff.detail}
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-dark-on-surface-variant pt-2">
              <span>Active City Context: {selectedCity}</span>
              <Link to="/trust" className="text-dark-primary hover:underline font-label">
                Inspect Dual Identity Vault →
              </Link>
            </div>
          </div>
        </div>
      </div>

      <SectionActionFooter selectedCity={selectedCity} onGoAuth={onGoAuth} />
    </div>
  );
};

export const PlansView = ({ selectedCity, onGoAuth }) => {
  const [activePhase, setActivePhase] = useState(0);
  const [openRisk, setOpenRisk] = useState(0);
  const currentPhase = GTM_PHASES[activePhase];

  return (
    <div className="flex flex-col gap-10">
      {/* 3-Phase Go-To-Market Roadmap */}
      <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 flex flex-col gap-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="font-label text-label-md text-light-primary">
              Section 7 · Strategic Go-To-Market Plan
            </span>
            <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight text-light-on-surface mt-1">
              From city discourse wedge to hyperlocal economic graph
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Disciplined sequence: establish daily habit via local news discussions first, expand into communities and events once density forms, then layer hyperlocal commerce and producer storefronts.
            </p>
          </div>
        </div>

        {/* Phase Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {GTM_PHASES.map((phase, idx) => {
            const active = activePhase === idx;
            return (
              <button
                key={phase.phase}
                type="button"
                onClick={() => setActivePhase(idx)}
                className={`text-left p-4 rounded-xl border transition-all flex flex-col gap-1.5 ${
                  active
                    ? 'bg-light-primary text-light-on-primary border-light-primary shadow-md'
                    : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant/50 hover:border-light-primary/40'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-label-md font-bold">{phase.phase}</span>
                  <span
                    className={`text-[11px] font-label px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-light-on-primary/15 text-light-on-primary'
                        : 'bg-light-surface-container-high text-light-on-surface-variant'
                    }`}
                  >
                    {phase.horizon}
                  </span>
                </div>
                <div className="font-headline text-title-md leading-snug">{phase.title}</div>
              </button>
            );
          })}
        </div>

        {/* Active Phase Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant/60">
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div>
              <span className="font-mono text-label-md text-light-primary">
                {currentPhase.phase} · {currentPhase.horizon}
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                {currentPhase.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-2 leading-relaxed">
                {currentPhase.thesis}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 font-label text-label-md text-light-on-surface">
              {currentPhase.visualMetric}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentPhase.modules.map((mod) => (
              <div
                key={mod}
                className="p-3.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/40 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-[18px] text-light-primary shrink-0 mt-0.5">
                  check_circle
                </span>
                <span className="font-body text-body-sm text-light-on-surface">{mod}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 8: News Portal Partnership & Coupon Loop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div>
            <span className="font-label text-label-md text-light-primary">
              Section 8 · News Portal & Local Commerce Flywheel
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
              Solving cold start alongside city newsrooms & neighborhood shops
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Instead of buying expensive social ads, CityClove equips established local news portals with monetization panels and structured discussion rooms — rewarding top citizen contributors with redeemable local shop coupons.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {NEWS_PARTNERSHIP_LOOP.map((node) => (
              <div
                key={node.step}
                className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50 flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-lg bg-dark-surface-container-lowest text-dark-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">{node.icon}</span>
                </div>
                <div className="min-w-0">
                  <div className="font-headline text-title-sm text-light-on-surface">
                    {node.step}. {node.actor}
                  </div>
                  <div className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    <strong className="text-light-on-surface">Brings:</strong> {node.gives}
                  </div>
                  <div className="font-body text-body-sm text-light-primary mt-0.5">
                    <strong>Receives:</strong> {node.gets}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="rounded-xl overflow-hidden border border-light-outline-variant/50 bg-light-surface-container-low">
            <img
              src="/hero-cityclove.jpg"
              alt="Neighborhood ecosystem linking kirana store, farmer dairy stand, and municipal bulletin"
              className="w-full h-64 object-cover"
            />
          </div>
          <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50 font-body text-body-sm text-light-on-surface-variant">
            Every storefront opened under Seller mode gets a clean URL at{' '}
            <code className="font-mono text-light-primary">cityclove.com/shop/:slug</code>, ward coverage filters, and direct customer inquiry inbox routing.
          </div>
        </div>
      </div>

      {/* Section 6: Challenges, Risks & Engineered Mitigations */}
      <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 flex flex-col gap-5">
        <div>
          <span className="font-label text-label-md text-light-error">
            Section 6 · Major Challenges & Risk Engineering
          </span>
          <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
            Five structural risks addressed in architecture
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {RISK_MITIGATIONS.map((item, idx) => {
            const expanded = openRisk === idx;
            return (
              <div
                key={item.risk}
                className="rounded-xl border border-light-outline-variant/50 bg-light-surface-container-low overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenRisk(expanded ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-light-surface-container-high/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-label-md text-light-primary">
                      0{idx + 1}
                    </span>
                    <span className="font-headline text-title-md text-light-on-surface">
                      {item.risk}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0">
                    {expanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {expanded && (
                  <div className="px-5 pb-4 pt-1 border-t border-light-outline-variant/40 grid grid-cols-1 md:grid-cols-2 gap-4 text-body-sm font-body">
                    <div>
                      <span className="font-label text-label-md text-light-error block mb-1">
                        Core Risk
                      </span>
                      <p className="text-light-on-surface-variant">{item.challenge}</p>
                    </div>
                    <div>
                      <span className="font-label text-label-md text-light-primary block mb-1">
                        CityClove Architecture Mitigation
                      </span>
                      <p className="text-light-on-surface">{item.mitigation}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <SectionActionFooter selectedCity={selectedCity} onGoAuth={onGoAuth} />
    </div>
  );
};

export const TrustView = ({ selectedCity, onGoAuth }) => {
  const [selectedBadge, setSelectedBadge] = useState(TRUST_BADGES[0]);
  const [publicAlias, setPublicAlias] = useState('Citizen Handle');

  return (
    <div className="flex flex-col gap-10">
      {/* Dual Identity Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 shadow-sm">
        <div className="lg:col-span-6 flex flex-col gap-4">
          <span className="font-label text-label-md text-light-primary">
            Section 9 · Dual Identity & Trust Architecture
          </span>
          <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight text-light-on-surface leading-tight">
            Honest civic freedom without anonymous abuse
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
            Every account stores one privately verified identity while letting the resident speak through either their public name or a shielded city pseudonym. Accountability and Trust Scores travel across handles internally — protecting open discussion on local infrastructure, corruption, and civic safety.
          </p>

          {/* Interactive Dual Identity Mode Selector */}
          <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/60 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-light-on-surface">
                Preview Public Posting Identity in {selectedCity}
              </span>
              <div className="inline-flex p-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/60">
                {['Citizen Handle', 'Anonymous Mode'].map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPublicAlias(label)}
                    className={`px-3 py-1 rounded-full font-label text-[11px] transition-colors ${
                      publicAlias === label
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant/60">
                <div className="text-[11px] font-label text-dark-primary mb-1">
                  1. Private Identity Vault
                </div>
                <div className="font-headline text-title-sm">Verified Gmail / Mobile KYC</div>
                <div className="font-body text-[11px] text-dark-on-surface-variant mt-1">
                  Encrypted at rest · Never leaked to feed viewers
                </div>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-lowest border border-light-primary/40">
                <div className="text-[11px] font-label text-light-primary mb-1">
                  2. Public Civic Mask
                </div>
                <div className="font-headline text-title-sm text-light-on-surface">
                  {publicAlias === 'Anonymous Mode'
                    ? `Anonymous ${selectedCity} Citizen`
                    : `@citizen_${selectedCity.toLowerCase()}`}
                </div>
                <div className="font-body text-[11px] text-light-on-surface-variant mt-1">
                  Displays earned Trust Score & Badges only
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-light-outline-variant/50 bg-light-surface-container-low">
          <img
            src="/images/dual-identity-tiles.jpg"
            alt="Obsidian metal vault tile cradling translucent emerald glass tile symbolizing private verification protecting public voice"
            className="w-full h-72 md:h-80 object-cover"
          />
        </div>
      </div>

      {/* Trust Badges Showcase */}
      <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 flex flex-col gap-5">
        <div>
          <span className="font-label text-label-md text-light-primary">
            Community Credibility System
          </span>
          <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
            Earn reputation that carries real weight in your city
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {TRUST_BADGES.map((badge) => {
            const active = selectedBadge.id === badge.id;
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setSelectedBadge(badge)}
                className={`text-left p-4 rounded-xl border transition-all flex flex-col gap-2 ${
                  active
                    ? 'bg-light-primary text-light-on-primary border-light-primary shadow-md'
                    : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant/50 hover:border-light-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-[24px]">{badge.icon}</span>
                <div className="font-headline text-title-md">{badge.title}</div>
                <div
                  className={`font-mono text-[11px] ${
                    active ? 'text-light-on-primary/85' : 'text-light-primary'
                  }`}
                >
                  {badge.scoreReq}
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50 flex items-center gap-3">
          <span className="material-symbols-outlined text-[24px] text-light-primary shrink-0">
            {selectedBadge.icon}
          </span>
          <div>
            <div className="font-headline text-title-sm text-light-on-surface">
              {selectedBadge.title} ({selectedBadge.scoreReq})
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {selectedBadge.desc}
            </p>
          </div>
        </div>
      </div>

      {/* Section 10: UI/UX Philosophy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant/60 flex flex-col gap-3">
          <span className="font-label text-label-md text-dark-primary">Section 10 · UI/UX Philosophy</span>
          <h2 className="font-headline text-headline-md">
            “Open app and instantly feel the pulse of your city.”
          </h2>
          <div className="flex flex-wrap gap-2 pt-1">
            {['Alive', 'Urban', 'Real-Time', 'Hyperlocal', 'High-Energy'].map((trait) => (
              <span
                key={trait}
                className="px-3 py-1 rounded-full bg-dark-primary-container/20 border border-dark-primary/40 text-dark-primary font-label text-label-md"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 flex flex-col gap-3">
          <span className="font-label text-label-md text-light-error">What CityClove Refuses To Be</span>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Designed from day one to avoid feeling like generic follower-chasing social media, empty SaaS dashboards, or slow 2000s bulletin boards.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {['Generic Social Clones', 'Empty SaaS Software', 'Traditional Static Forums'].map((anti) => (
              <span
                key={anti}
                className="px-3 py-1 rounded-full bg-light-error-container/40 text-light-error font-label text-label-md"
              >
                {anti}
              </span>
            ))}
          </div>
        </div>
      </div>

      <SectionActionFooter selectedCity={selectedCity} onGoAuth={onGoAuth} />
    </div>
  );
};

export const InvestorsView = ({ selectedCity, onGoAuth }) => {
  const [cityCount, setCityCount] = useState(12);
  const activeCityMeta = CITIES_DATA.find((c) => c.id === selectedCity) || CITIES_DATA[0];

  const avgShopsPerCity = 180;
  const avgNewsPartners = 4;

  return (
    <div className="flex flex-col gap-10">
      {/* Venture Thesis Banner */}
      <div className="bg-dark-surface-container-lowest text-dark-on-surface rounded-xl border border-dark-outline-variant/60 p-6 md:p-10 flex flex-col gap-5">
        <span className="font-label text-label-md text-dark-primary">
          Section 5 · Strategic Product & Investor Brief
        </span>
        <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight leading-tight max-w-3xl">
          Hyperlocal network effects create city-by-city defensibility
        </h1>
        <p className="font-body text-body-lg text-dark-on-surface-variant max-w-3xl leading-relaxed">
          Once sufficient civic participation forms inside a single city’s wards, breaking news commentary, ward reporting, local shop reviews, and direct producer listings compound into an indispensable daily city operating layer.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {INVESTOR_PILLARS.map((item) => (
            <div
              key={item.title}
              className="p-4 rounded-xl bg-dark-surface-container border border-dark-outline-variant/50 flex flex-col gap-2"
            >
              <span className="material-symbols-outlined text-[22px] text-dark-primary">
                {item.icon}
              </span>
              <h2 className="font-headline text-title-sm text-dark-on-surface">{item.title}</h2>
              <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Illustrative City Rollout Model */}
      <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/60 p-6 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-md text-light-primary">
              Illustrative Expansion Scenario (Planning Model)
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
              City-by-city cluster rollout beyond {selectedCity}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Starting with Malwa cluster ({activeCityMeta.name}, Bhopal, Ujjain, Dewas) before replicating across Tier-2 & Tier-1 corridors. Figures below illustrate target rollout structure.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-light-surface-container-low px-4 py-2.5 rounded-xl border border-light-outline-variant/60 shrink-0">
            <label htmlFor="city-scale-slider" className="font-label text-label-md text-light-on-surface">
              Target Cities: <strong className="text-light-primary tabular-nums">{cityCount}</strong>
            </label>
            <input
              id="city-scale-slider"
              type="range"
              min="4"
              max="50"
              step="2"
              value={cityCount}
              onChange={(e) => setCityCount(Number(e.target.value))}
              className="accent-light-primary cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50">
            <div className="font-label text-label-md text-light-on-surface-variant">
              Active Civic Corridors
            </div>
            <div className="font-headline text-3xl font-bold text-light-on-surface tabular-nums mt-1">
              {cityCount} Cities
            </div>
            <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Anchored on Malwa Pilot: Indore, Bhopal, Ujjain, Dewas
            </div>
          </div>

          <div className="p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50">
            <div className="font-label text-label-md text-light-on-surface-variant">
              Modeled Partner News Desks
            </div>
            <div className="font-headline text-3xl font-bold text-light-primary tabular-nums mt-1">
              {(cityCount * avgNewsPartners).toLocaleString()} Portals
            </div>
            <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
              4 local news desks per city driving daily discussion triggers
            </div>
          </div>

          <div className="p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant/50">
            <div className="font-label text-label-md text-light-on-surface-variant">
              Modeled Local Storefront Capacity
            </div>
            <div className="font-headline text-3xl font-bold text-light-on-surface tabular-nums mt-1">
              {(cityCount * avgShopsPerCity).toLocaleString()} Shops
            </div>
            <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Kirana, dairy, vegetable farms & MSME producers per corridor
            </div>
          </div>
        </div>
      </div>

      <SectionActionFooter selectedCity={selectedCity} onGoAuth={onGoAuth} />
    </div>
  );
};
