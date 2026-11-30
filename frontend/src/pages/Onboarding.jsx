import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';

const CITIES_DATA = [
  { id: 'Indore', name: 'Indore' },
  { id: 'Bhopal', name: 'Bhopal' },
  { id: 'Ujjain', name: 'Ujjain' },
  { id: 'Dewas', name: 'Dewas' },
];

const PLATFORM_PILLARS = [
  {
    icon: 'forum',
    title: 'Live City Community',
    desc: 'Local posts, news updates, discussions, comments, polls, and real-time community interactions.',
  },
  {
    icon: 'map',
    title: 'Smart Civic Map',
    desc: 'GPS-based civic issue reporting, ward-wise incident mapping, public alerts, and location-based updates.',
  },
  {
    icon: 'storefront',
    title: 'Local Business Digitization',
    desc: 'Digital storefronts, product catalogues, shop discovery, customer reviews, and business inquiries.',
  },
  {
    icon: 'agriculture',
    title: 'Farmer & Producer Connect',
    desc: 'Connect local farmers, dairy suppliers, and MSME producers directly with nearby consumers.',
  },
  {
    icon: 'chat',
    title: 'Unified Communication',
    desc: 'Personal messaging, business inquiries, and community discussion rooms.',
  },
  {
    icon: 'campaign',
    title: 'City Hall & Public Alerts',
    desc: 'Dedicated space for municipal updates, civic discussions, and awareness of local issues.',
  },
];

const Onboarding = () => {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [selectedCity, setSelectedCity] = useState('Indore');
  const [phone, setPhone] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [isSeller, setIsSeller] = useState(false);
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [otp, setOtp] = useState('');
  const [receivedOtpHint, setReceivedOtpHint] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { setCity } = useUIStore();
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const sendOtpMutation = useMutation({
    mutationFn: (phoneStr) => apiClient.post('/auth/request-otp', { mobile: phoneStr }),
    onSuccess: (res) => {
      const hint = res?.data?.dev_otp || '';
      setReceivedOtpHint(hint);
      setStep('otp');
      setErrorMsg('');
    },
    onError: (err) => {
      setErrorMsg(err.message || err.error || 'Failed to send OTP. Please try again.');
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (data) => apiClient.post('/auth/verify-otp', data),
    onSuccess: (data) => {
      setAuth(data.data.user, data.data.accessToken);
      setCity(selectedCity);
      navigate('/feed');
    },
    onError: (err) => {
      setErrorMsg(err.message || err.error || 'Authentication failed. Please try again.');
    },
  });

  const handlePhoneSubmit = (e) => {
    e.preventDefault();
    if (phone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (authMode === 'signup' && !displayName.trim()) {
      setErrorMsg('Please enter your name to create an account.');
      return;
    }
    setErrorMsg('');
    sendOtpMutation.mutate(phone);
  };

  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setErrorMsg('');
    verifyOtpMutation.mutate({
      mobile: phone,
      otp,
      city: selectedCity,
      ...(authMode === 'signup'
        ? {
            displayName: displayName.trim(),
            username: username.trim() || undefined,
            isSeller,
          }
        : {}),
    });
  };

  const switchMode = (mode) => {
    setAuthMode(mode);
    setStep('phone');
    setOtp('');
    setReceivedOtpHint('');
    setErrorMsg('');
  };

  useEffect(() => {
    if (window.innerWidth > 768 && step === 'phone') {
      document.getElementById('phone-input')?.focus();
    }
  }, [step, authMode]);

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col font-body-md antialiased selection:bg-primary-fixed-dim selection:text-on-primary-fixed">
      {/* Sticky Top Navbar + Red Hackathon Demo Bar */}
      <div className="sticky top-0 z-50 w-full shadow-sm">
        {/* Top Bar with Official CityClove Logo & Direct Location Selector */}
        <header className="w-full border-b border-outline-variant/30 bg-surface-container-lowest">
          <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/logo.png"
                alt="CityClove Logo"
                className="w-9 h-9 rounded-lg object-cover border border-outline-variant/30 shrink-0"
              />
              <span className="font-headline-md text-lg font-bold tracking-tight text-on-surface">
                CityClove
              </span>
              <span className="hidden md:inline-block text-xs text-on-surface-variant border-l border-outline-variant/50 pl-3 ml-1 truncate">
                Hyperlocal City Connection Platform
              </span>
            </div>

            {/* Direct Top Location Selector */}
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="top-city-select" className="hidden sm:inline text-xs font-medium text-on-surface-variant">
                City:
              </label>
              <div className="relative flex items-center bg-surface-container-low border border-outline-variant/50 rounded-lg px-2.5 py-1.5 hover:border-primary/60 transition-colors">
                <span className="material-symbols-outlined text-[16px] text-primary mr-1.5 pointer-events-none">
                  location_on
                </span>
                <select
                  id="top-city-select"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-on-surface outline-none cursor-pointer pr-1"
                >
                  {CITIES_DATA.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* Red Demo Login Bar for Hackathon Judges */}
        <div className="w-full bg-red-600 text-white border-b border-red-700">
          <div className="max-w-6xl mx-auto px-4 md:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs md:text-sm font-semibold">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              <span>Demo for Hackathon Judges</span>
              <span className="hidden md:inline text-red-100 font-normal">
                — Instant 1-click access without OTP
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  verifyOtpMutation.mutate({ mobile: '9876543210', otp: '123456', city: selectedCity });
                }}
                disabled={verifyOtpMutation.isPending}
                className="px-3.5 py-1.5 rounded-md bg-white text-red-700 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
                <span>Demo 1 (@pulse_indore)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  verifyOtpMutation.mutate({ mobile: '9111122222', otp: '123456', city: selectedCity });
                }}
                disabled={verifyOtpMutation.isPending}
                className="px-3.5 py-1.5 rounded-md bg-red-800 text-white hover:bg-red-900 border border-red-400/40 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]">person</span>
                <span>Demo 2 (@dhanush)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Hero Visual, Vision & 6 Core Pillars */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="font-headline-md text-3xl md:text-4xl font-bold tracking-tight text-on-surface leading-tight">
              CityClove – Hyperlocal City Connection Platform
            </h1>

            <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">
              CityClove digitally connects citizens, farmers, local businesses, MSMEs, and civic
              authorities within a city—bringing real-time community discussions, local news,
              ward-level incident mapping, local shop discovery, agricultural product listings, and
              business digitization onto a single platform.
            </p>
          </div>

          {/* Editorial Neighborhood Illustration */}
          <div className="rounded-xl overflow-hidden border border-outline-variant/40 bg-surface-container-lowest">
            <img
              src="/hero-cityclove.jpg"
              alt="CityClove connecting local kirana stores, farmers, dairy suppliers, and civic wards"
              className="w-full h-56 md:h-64 object-cover"
            />
          </div>

          {/* 6 Core Feature Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PLATFORM_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-surface-container-low border border-outline-variant/40 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">{pillar.icon}</span>
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-on-surface leading-snug">
                    {pillar.title}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Mission Footer */}
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs text-on-surface-variant leading-relaxed">
            <span className="font-semibold text-on-surface">Mission: </span>
            By connecting local producers directly with consumers, enabling citizens to report and
            discuss civic problems, and helping small businesses establish digital storefronts,
            CityClove strengthens local economies, improves civic participation, promotes digital
            inclusion, and supports cleaner, better-connected cities.
          </div>
        </section>

        {/* Right Column: Active Login / Sign Up */}
        <section className="lg:col-span-5 w-full lg:sticky lg:top-32">
          <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-6 shadow-sm flex flex-col gap-5">
            {/* Active Login / Sign Up Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/30">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/30'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                  authMode === 'signup'
                    ? 'bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/30'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant/30">
              <span className="text-on-surface-variant">Active City</span>
              <span className="font-semibold text-primary flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">location_on</span>
                <span>{selectedCity}</span>
              </span>
            </div>

            {/* Error Alert */}
            {errorMsg && (
              <div className="p-3 rounded-lg bg-error-container text-on-error-container border border-error/20 flex items-start gap-2 text-xs">
                <span className="material-symbols-outlined text-[16px] text-error shrink-0 mt-0.5">
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Phone / Sign Up Form vs OTP Verification */}
            {step === 'phone' ? (
              <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-4">
                {authMode === 'signup' && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-on-surface-variant" htmlFor="signup-name">
                        Full Name *
                      </label>
                      <input
                        id="signup-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm text-on-surface"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-on-surface-variant" htmlFor="signup-username">
                          Username (optional)
                        </label>
                        <input
                          id="signup-username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                          placeholder="aarav_indore"
                          className="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm text-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-on-surface-variant">
                          Account Type
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsSeller((v) => !v)}
                          className={`h-11 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                            isSeller
                              ? 'bg-primary-container text-on-primary-container border-primary/40'
                              : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40'
                          }`}
                        >
                          <span>{isSeller ? 'Seller / Farmer' : 'Citizen'}</span>
                          <span className="material-symbols-outlined text-[16px]">
                            {isSeller ? 'storefront' : 'person'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant" htmlFor="phone-input">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant pointer-events-none">
                      +91
                    </span>
                    <input
                      id="phone-input"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="w-full h-11 pl-12 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm text-on-surface tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={phone.length !== 10 || sendOtpMutation.isPending}
                  className="w-full h-11 rounded-lg bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <span>
                    {sendOtpMutation.isPending
                      ? 'Sending verification code...'
                      : authMode === 'signup'
                      ? 'Sign Up & Send Code'
                      : 'Login with OTP'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-on-surface-variant" htmlFor="otp-input">
                      Verification Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setStep('phone')}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Change number
                    </button>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Sent to +91 {phone}
                  </p>
                  {receivedOtpHint && (
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant">
                        Demo verification code: <strong className="text-on-surface tabular-nums">{receivedOtpHint}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtp(receivedOtpHint)}
                        className="text-primary font-semibold hover:underline"
                      >
                        Fill code
                      </button>
                    </div>
                  )}
                  <input
                    id="otp-input"
                    type="text"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    className="w-full h-12 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-base text-center tracking-[0.4em] text-on-surface tabular-nums"
                  />
                </div>

                <button
                  type="submit"
                  disabled={otp.length !== 6 || verifyOtpMutation.isPending}
                  className="w-full h-11 rounded-lg bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <span>
                    {verifyOtpMutation.isPending
                      ? 'Verifying...'
                      : authMode === 'signup'
                      ? 'Complete Sign Up'
                      : 'Verify & Enter City'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                </button>
              </form>
            )}

            {/* Red Demo Login Box Inside Auth Card Too for Quick Access */}
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">verified_user</span>
                  <span>Demo for Hackathon Judges</span>
                </span>
                <span className="text-[11px] font-medium text-red-600">No OTP needed</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    verifyOtpMutation.mutate({ mobile: '9876543210', otp: '123456', city: selectedCity });
                  }}
                  disabled={verifyOtpMutation.isPending}
                  className="py-2 px-3 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
                  <span>Demo 1</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    verifyOtpMutation.mutate({ mobile: '9111122222', otp: '123456', city: selectedCity });
                  }}
                  disabled={verifyOtpMutation.isPending}
                  className="py-2 px-3 rounded-md bg-white hover:bg-red-100 text-red-700 border border-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[15px]">person</span>
                  <span>Demo 2</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Onboarding;
