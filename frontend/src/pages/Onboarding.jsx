import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { GoogleLogin } from '@react-oauth/google';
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
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [isSeller, setIsSeller] = useState(false);
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [otp, setOtp] = useState('');
  const [pendingGoogle, setPendingGoogle] = useState(null); // { credential, email, avatar }
  const [infoMsg, setInfoMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { setCity } = useUIStore();
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const onAuthSuccess = (data) => {
    setAuth(data.data.user, data.data.accessToken);
    setCity(selectedCity);
    navigate('/feed');
  };

  // Demo quick login (mobile OTP shortcut for seeded demo users)
  const demoLoginMutation = useMutation({
    mutationFn: (data) => apiClient.post('/auth/verify-otp', data),
    onSuccess: onAuthSuccess,
    onError: (err) => {
      setErrorMsg(err.message || err.error || 'Demo login failed.');
    },
  });

  // Google One Tap / OAuth ID-token login & signup
  const googleAuthMutation = useMutation({
    mutationFn: (data) => apiClient.post('/auth/google', data),
    onSuccess: (res, variables) => {
      if (res?.data?.needsSignup) {
        const gp = res.data.googleProfile || {};
        setAuthMode('signup');
        setStep('email');
        setPendingGoogle({
          credential: variables.credential,
          email: gp.email || '',
          avatar: gp.avatar || '',
        });
        if (gp.displayName) setDisplayName(gp.displayName);
        if (gp.email) {
          setEmail(gp.email);
          setUsername(gp.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 22));
        }
        setErrorMsg('');
        setInfoMsg('No account found for this Gmail. Confirm your details below to complete sign up.');
        return;
      }
      setPendingGoogle(null);
      onAuthSuccess(res);
    },
    onError: (err) => {
      setInfoMsg('');
      setErrorMsg(err.message || err.error || 'Google authentication failed.');
    },
  });

  // Email OTP (Brevo / Resend)
  const sendEmailOtpMutation = useMutation({
    mutationFn: ({ emailStr, purpose }) =>
      apiClient.post('/auth/request-email-otp', { email: emailStr, purpose }),
    onSuccess: (res) => {
      if (res?.data?.needsSignup) {
        setAuthMode('signup');
        setStep('email');
        setErrorMsg('');
        setInfoMsg('No account found for this email. Fill in your details below to sign up.');
        setTimeout(() => document.getElementById('signup-name')?.focus(), 50);
        return;
      }
      setInfoMsg('');
      setStep('otp');
      setErrorMsg('');
    },
    onError: (err) => {
      setInfoMsg('');
      setErrorMsg(err.message || err.error || 'Failed to send verification email.');
    },
  });

  const verifyEmailOtpMutation = useMutation({
    mutationFn: (data) => apiClient.post('/auth/verify-email-otp', data),
    onSuccess: onAuthSuccess,
    onError: (err) => {
      setErrorMsg(err.message || err.error || 'Invalid or expired verification code.');
    },
  });

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    if (pendingGoogle) {
      if (!displayName.trim()) {
        setErrorMsg('Please enter your name to create an account.');
        return;
      }
      setErrorMsg('');
      googleAuthMutation.mutate({
        credential: pendingGoogle.credential,
        city: selectedCity,
        mode: 'signup',
        displayName: displayName.trim(),
        username: username.trim() || undefined,
        isSeller,
      });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (authMode === 'signup' && !displayName.trim()) {
      setErrorMsg('Please enter your name to create an account.');
      return;
    }
    setErrorMsg('');
    setInfoMsg('');
    sendEmailOtpMutation.mutate({ emailStr: cleanEmail, purpose: authMode });
  };

  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setErrorMsg('');
    verifyEmailOtpMutation.mutate({
      email: email.trim().toLowerCase(),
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
    setStep('email');
    setOtp('');
    setPendingGoogle(null);
    setInfoMsg('');
    setErrorMsg('');
  };

  useEffect(() => {
    if (window.innerWidth > 768 && step === 'email') {
      document.getElementById('email-input')?.focus();
    }
  }, [step, authMode]);

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col font-body-md antialiased selection:bg-primary-fixed-dim selection:text-on-primary-fixed">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-outline-variant/30 bg-surface-container-lowest/95 backdrop-blur-sm">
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

          {/* Clean Single-Border Top Location Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-on-surface-variant">
              City
            </span>
            <div className="relative flex items-center bg-surface-container-low border border-outline-variant/60 rounded-lg hover:border-primary/60 transition-colors">
              <span className="material-symbols-outlined text-[16px] text-primary pl-2.5 pointer-events-none">
                location_on
              </span>
              <select
                id="top-city-select"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="appearance-none border-0 bg-transparent focus:ring-0 focus:outline-none text-xs font-semibold text-on-surface cursor-pointer pl-1.5 pr-7 py-1.5"
              >
                {CITIES_DATA.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined text-[16px] text-on-surface-variant absolute right-2 pointer-events-none">
                expand_more
              </span>
            </div>
          </div>
        </div>
      </header>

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

        {/* Right Column: Prominent Red Hackathon Demo Panel + Google & Email OTP Login/Sign Up */}
        <section className="lg:col-span-5 w-full lg:sticky lg:top-24 flex flex-col gap-4">
          {/* Attention-Seeking Red Demo Login Panel */}
          <div className="bg-red-600 text-white rounded-xl p-5 shadow-md border border-red-700 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="material-symbols-outlined text-[18px]">verified_user</span>
                  <span>Demo for Hackathon Judges</span>
                </div>
                <p className="text-xs text-red-100 mt-0.5">
                  Instant 1-click access into {selectedCity} — no OTP required.
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-red-800 text-[10px] font-bold uppercase tracking-wider border border-red-400/40 shrink-0">
                1-Click
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  demoLoginMutation.mutate({ mobile: '9876543210', otp: '123456', city: selectedCity });
                }}
                disabled={demoLoginMutation.isPending}
                className="py-2.5 px-3.5 rounded-lg bg-white text-red-700 hover:bg-red-50 text-xs font-bold flex items-center justify-between gap-2 transition-colors shadow-sm disabled:opacity-60"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-[17px] shrink-0">admin_panel_settings</span>
                  <div className="text-left min-w-0">
                    <div className="truncate">Demo 1</div>
                    <div className="text-[10px] font-medium text-red-600 truncate">@pulse_indore · Admin</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] shrink-0">arrow_forward</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  demoLoginMutation.mutate({ mobile: '9111122222', otp: '123456', city: selectedCity });
                }}
                disabled={demoLoginMutation.isPending}
                className="py-2.5 px-3.5 rounded-lg bg-red-800 text-white hover:bg-red-900 border border-red-400/50 text-xs font-bold flex items-center justify-between gap-2 transition-colors disabled:opacity-60"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-[17px] shrink-0">person</span>
                  <div className="text-left min-w-0">
                    <div className="truncate">Demo 2</div>
                    <div className="text-[10px] font-medium text-red-200 truncate">@dhanush · Citizen</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] shrink-0">arrow_forward</span>
              </button>
            </div>
          </div>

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

            {/* Google One Tap & Direct Gmail Login/Signup */}
            {!pendingGoogle && (
              <div className="flex flex-col gap-2">
                <div className="w-full flex justify-center">
                  <GoogleLogin
                    onSuccess={(credentialResponse) => {
                      if (!credentialResponse?.credential) {
                        setErrorMsg('No Google credential received.');
                        return;
                      }
                      setErrorMsg('');
                      setInfoMsg('');
                      googleAuthMutation.mutate({
                        credential: credentialResponse.credential,
                        city: selectedCity,
                        mode: authMode,
                        ...(authMode === 'signup'
                          ? {
                              displayName: displayName.trim() || undefined,
                              username: username.trim() || undefined,
                              isSeller,
                            }
                          : {}),
                      });
                    }}
                    onError={() => setErrorMsg('Google sign-in failed or was cancelled.')}
                    useOneTap
                    theme="outline"
                    size="large"
                    shape="rectangular"
                    text={authMode === 'signup' ? 'signup_with' : 'signin_with'}
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <div className="h-px bg-outline-variant/40 flex-1" />
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    or continue with email OTP
                  </span>
                  <div className="h-px bg-outline-variant/40 flex-1" />
                </div>
              </div>
            )}

            {/* Verified Gmail Card when completing Google Sign Up */}
            {pendingGoogle && (
              <div className="p-3 rounded-lg bg-primary-container/40 border border-primary/30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {pendingGoogle.avatar && (
                    <img
                      src={pendingGoogle.avatar}
                      alt=""
                      className="w-8 h-8 rounded-lg object-cover border border-outline-variant/40 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-on-surface truncate">
                      {pendingGoogle.email}
                    </div>
                    <div className="text-[11px] text-primary font-medium">
                      Verified via Google
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingGoogle(null);
                    setInfoMsg('');
                  }}
                  className="text-xs text-on-surface-variant hover:text-on-surface font-medium shrink-0"
                >
                  Change
                </button>
              </div>
            )}

            {/* Info Banner (Redirect from Login -> Sign Up) */}
            {infoMsg && (
              <div className="p-3 rounded-lg bg-primary-container/50 text-on-primary-container border border-primary/25 flex items-start gap-2 text-xs">
                <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5">
                  info
                </span>
                <span>{infoMsg}</span>
              </div>
            )}

            {/* Error Alert */}
            {errorMsg && (
              <div className="p-3 rounded-lg bg-error-container text-on-error-container border border-error/20 flex items-start gap-2 text-xs">
                <span className="material-symbols-outlined text-[16px] text-error shrink-0 mt-0.5">
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Email / Sign Up Form vs OTP Verification */}
            {step === 'email' ? (
              <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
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

                {!pendingGoogle && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface-variant" htmlFor="email-input">
                      Email Address *
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        mail
                      </span>
                      <input
                        id="email-input"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm text-on-surface"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    pendingGoogle
                      ? !displayName.trim() || googleAuthMutation.isPending
                      : !email.trim() || sendEmailOtpMutation.isPending
                  }
                  className="w-full h-11 rounded-lg bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <span>
                    {pendingGoogle
                      ? googleAuthMutation.isPending
                        ? 'Creating account...'
                        : 'Complete Sign Up with Google'
                      : sendEmailOtpMutation.isPending
                      ? 'Sending code to email...'
                      : authMode === 'signup'
                      ? 'Sign Up & Send Email OTP'
                      : 'Send Login OTP'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-on-surface-variant" htmlFor="otp-input">
                      Email Verification Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setStep('email')}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Change email
                    </button>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    We sent a 6-digit code to <strong className="text-on-surface">{email}</strong>
                  </p>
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
                  disabled={otp.length !== 6 || verifyEmailOtpMutation.isPending}
                  className="w-full h-11 rounded-lg bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <span>
                    {verifyEmailOtpMutation.isPending
                      ? 'Verifying...'
                      : authMode === 'signup'
                      ? 'Complete Sign Up'
                      : 'Verify & Enter City'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                </button>

                <button
                  type="button"
                  disabled={sendEmailOtpMutation.isPending}
                  onClick={() => sendEmailOtpMutation.mutate({ emailStr: email.trim().toLowerCase(), purpose: authMode })}
                  className="text-xs text-primary hover:underline font-medium self-center"
                >
                  {sendEmailOtpMutation.isPending ? 'Resending...' : 'Resend verification code'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Onboarding;
