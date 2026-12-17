import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { GoogleLogin } from '@react-oauth/google';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import { CITIES_DATA } from '../data/strategicReportData';
import LiveCityMockup from '../components/landing/LiveCityMockup';
import {
  IdeaView,
  PlansView,
  TrustView,
  InvestorsView,
} from '../components/landing/StrategicViews';

const NAV_PAGES = [
  { path: '/', label: 'Access & Pulse', icon: 'sensors' },
  { path: '/idea', label: 'Current Idea', icon: 'lightbulb' },
  { path: '/plans', label: 'Next Plans', icon: 'route' },
  { path: '/trust', label: 'Trust & Identity', icon: 'verified_user' },
  { path: '/investors', label: 'Investors', icon: 'trending_up' },
];

const Onboarding = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const { setCity, activeCity } = useUIStore();
  const { setAuth, isAuthenticated } = useAuthStore();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [selectedCity, setSelectedCity] = useState(activeCity || 'Indore');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [isSeller, setIsSeller] = useState(false);
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [otp, setOtp] = useState('');
  const [pendingGoogle, setPendingGoogle] = useState(null); // { credential, email, avatar }
  const [infoMsg, setInfoMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cityMeta = CITIES_DATA.find((c) => c.id === selectedCity) || CITIES_DATA[0];

  const onAuthSuccess = (data) => {
    setAuth(data.data.user, data.data.accessToken);
    setCity(selectedCity);
    navigate('/feed');
  };

  // Demo quick login (Dhanush account shortcut)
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

  const scrollToAuth = (mode = 'login') => {
    switchMode(mode);
    if (currentPath !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById('cityclove-auth-console')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    } else {
      document.getElementById('cityclove-auth-console')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleCityChange = (nextCity) => {
    setSelectedCity(nextCity);
    setCity(nextCity);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPath]);

  useEffect(() => {
    if (currentPath === '/' && window.innerWidth > 1024 && step === 'email') {
      document.getElementById('email-input')?.focus();
    }
  }, [step, authMode, currentPath]);

  return (
    <div className="bg-light-background text-light-on-surface min-h-screen flex flex-col font-body antialiased selection:bg-light-primary-container selection:text-light-on-primary-container">
      {/* Sticky Frosted Header + Sub-page Navigation + Global City Selector */}
      <header className="sticky top-0 z-50 w-full border-b border-light-outline-variant/60 bg-light-surface-container-lowest/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand Mark */}
          <Link to="/" className="flex items-center gap-2.5 min-w-0 shrink-0">
            <img
              src="/logo.png"
              alt="CityClove Logo"
              className="w-9 h-9 rounded-sm object-cover border border-dark-outline-variant/60 shrink-0"
            />
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-headline text-headline-md tracking-tight text-light-on-surface">
                CityClove
              </span>
              <span className="font-script text-script-sm text-light-primary shrink-0">
                {selectedCity.toLowerCase()}
              </span>
            </div>
            <span className="hidden xl:inline-block font-mono text-[11px] text-light-on-surface-variant border-l border-light-outline-variant/60 pl-2.5 ml-1">
              cityclove.com
            </span>
          </Link>

          {/* Desktop Sub-page Navigation */}
          <nav
            aria-label="CityClove sections"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/40"
          >
            {NAV_PAGES.map((item) => {
              const active = currentPath === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-light-primary text-light-on-primary shadow-xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-high/60'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: City Selector + Enter / Sign In Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center bg-light-surface-container-low border border-light-outline-variant/70 rounded-full hover:border-light-primary transition-colors">
              <span
                className="material-symbols-outlined text-[16px] text-light-primary pl-3 pointer-events-none"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                location_on
              </span>
              <label htmlFor="top-city-select" className="sr-only">
                Select city
              </label>
              <select
                id="top-city-select"
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value)}
                className="appearance-none border-0 bg-transparent focus:ring-0 focus:outline-none font-label text-label-md text-light-on-surface cursor-pointer pl-1.5 pr-7 py-2"
              >
                {CITIES_DATA.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant absolute right-2 pointer-events-none">
                expand_more
              </span>
            </div>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setCity(selectedCity);
                  navigate('/feed');
                }}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
              >
                <span>Open Feed</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            ) : (
              currentPath !== '/' && (
                <button
                  type="button"
                  onClick={() => scrollToAuth('login')}
                  className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
                >
                  <span>Sign In</span>
                  <span className="material-symbols-outlined text-[16px]">login</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Mobile / Tablet Scrollable Sub-page Nav Strip */}
        <div className="lg:hidden border-t border-light-outline-variant/40 bg-light-surface-container-lowest/95 px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {NAV_PAGES.map((item) => {
            const active = currentPath === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10">
        {currentPath === '/idea' && (
          <IdeaView selectedCity={selectedCity} onGoAuth={scrollToAuth} />
        )}

        {currentPath === '/plans' && (
          <PlansView selectedCity={selectedCity} onGoAuth={scrollToAuth} />
        )}

        {currentPath === '/trust' && (
          <TrustView selectedCity={selectedCity} onGoAuth={scrollToAuth} />
        )}

        {currentPath === '/investors' && (
          <InvestorsView selectedCity={selectedCity} onGoAuth={scrollToAuth} />
        )}

        {currentPath === '/' && (
          <div className="flex flex-col gap-12">
            {/* Primary Above-the-Fold Split: Editorial Scene + Interactive Mockup (Left) | Auth Console (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Left 7 Columns */}
              <section className="lg:col-span-7 flex flex-col gap-6">
                {/* Editorial Framed Hero Card with Open Sky Header Overlay */}
                <div className="relative rounded-xl overflow-hidden border border-light-outline-variant/60 bg-light-surface-container-lowest shadow-sm">
                  <div className="relative h-[300px] sm:h-[330px] md:h-[360px] w-full overflow-hidden">
                    <img
                      src="/images/cityclove-square-hero.jpg"
                      alt="Morning city square in Indore showing citizens discussing local news, cycling couriers, and produce stands"
                      className="w-full h-full object-cover object-right-bottom"
                    />
                    {/* Calm directional fade keeping the left headline ultra legible */}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(105deg, rgba(244,251,244,0.96) 0%, rgba(244,251,244,0.88) 44%, rgba(244,251,244,0.18) 82%, rgba(244,251,244,0.02) 100%)',
                      }}
                    />

                    <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-between max-w-xl">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/60 font-label text-label-md text-light-primary">
                          <span className="w-2 h-2 rounded-full bg-brand-clover animate-pulse" />
                          <span>{cityMeta.tagline}</span>
                        </span>
                      </div>

                      <div className="flex flex-col gap-2.5 my-auto">
                        <h1 className="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-light-on-surface leading-[1.12]">
                          The social &amp; discussion infrastructure for cities.
                        </h1>
                        <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
                          Replace scattered Instagram comments, WhatsApp forwards, and dead groups with one live digital layer for{' '}
                          <strong className="text-light-on-surface font-semibold">{selectedCity}</strong> news discourse, civic ward maps, dual-identity safety, and local storefronts.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to="/idea"
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-dark-surface-container-lowest text-dark-on-surface font-label text-label-md hover:opacity-95 transition-opacity"
                        >
                          <span>Read Strategic Idea</span>
                          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                        </Link>
                        <Link
                          to="/plans"
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant/70 text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors"
                        >
                          <span>3-Phase Roadmap</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Interactive CityClove App Preview (Reacts to Selected City) */}
                <LiveCityMockup
                  selectedCity={selectedCity}
                  onQuickJoin={() => scrollToAuth('signup')}
                />
              </section>

              {/* Right 5 Columns: Sticky Functional Login / Sign Up Console */}
              <section
                id="cityclove-auth-console"
                className="lg:col-span-5 w-full lg:sticky lg:top-24 flex flex-col gap-4"
              >
                <div className="bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-6 shadow-[0_20px_50px_rgba(14,21,17,0.08)] flex flex-col gap-5">
                  {/* Console Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-label text-label-md text-light-primary">
                        cityclove.com Access
                      </div>
                      <h2 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                        {authMode === 'login'
                          ? `Enter ${selectedCity} Live`
                          : `Join ${selectedCity} Network`}
                      </h2>
                    </div>

                    <div className="px-2.5 py-1 rounded-full bg-light-secondary-container/60 text-light-on-secondary-container font-label text-[11px] flex items-center gap-1 shrink-0">
                      <span className="material-symbols-outlined text-[14px]">location_on</span>
                      <span>{selectedCity}</span>
                    </div>
                  </div>

                  {/* Active Login / Sign Up Switcher */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/50">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`min-h-[38px] px-3 rounded-full font-label text-label-md transition-colors ${
                        authMode === 'login'
                          ? 'bg-light-primary text-light-on-primary shadow-xs'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`min-h-[38px] px-3 rounded-full font-label text-label-md transition-colors ${
                        authMode === 'signup'
                          ? 'bg-light-primary text-light-on-primary shadow-xs'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  {/* Google One Tap & Direct Gmail Login/Signup */}
                  {!pendingGoogle && (
                    <div className="flex flex-col gap-2.5">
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
                          shape="pill"
                          text={authMode === 'signup' ? 'signup_with' : 'signin_with'}
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <div className="h-px bg-light-outline-variant/50 flex-1" />
                        <span className="font-label text-[11px] text-light-on-surface-variant">
                          or continue with email OTP
                        </span>
                        <div className="h-px bg-light-outline-variant/50 flex-1" />
                      </div>
                    </div>
                  )}

                  {/* Verified Gmail Card when completing Google Sign Up */}
                  {pendingGoogle && (
                    <div className="p-3 rounded-lg bg-light-secondary-container/40 border border-light-primary/30 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {pendingGoogle.avatar && (
                          <img
                            src={pendingGoogle.avatar}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover border border-light-outline-variant/50 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-headline text-label-md text-light-on-surface truncate">
                            {pendingGoogle.email}
                          </div>
                          <div className="font-label text-[11px] text-light-primary">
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
                        className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  )}

                  {/* Info Banner (Redirect from Login -> Sign Up) */}
                  {infoMsg && (
                    <div className="p-3 rounded-lg bg-light-secondary-container/50 text-light-on-secondary-container border border-light-primary/25 flex items-start gap-2 font-body text-body-sm">
                      <span className="material-symbols-outlined text-[16px] text-light-primary shrink-0 mt-0.5">
                        info
                      </span>
                      <span>{infoMsg}</span>
                    </div>
                  )}

                  {/* Error Alert */}
                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/25 flex items-start gap-2 font-body text-body-sm">
                      <span className="material-symbols-outlined text-[16px] text-light-error shrink-0 mt-0.5">
                        error
                      </span>
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Email / Sign Up Form vs OTP Verification */}
                  {step === 'email' ? (
                    <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3.5">
                      {authMode === 'signup' && (
                        <>
                          <div className="flex flex-col gap-1">
                            <label
                              className="font-label text-label-md text-light-on-surface-variant"
                              htmlFor="signup-name"
                            >
                              Full Name *
                            </label>
                            <input
                              id="signup-name"
                              type="text"
                              required
                              value={displayName}
                              onChange={(e) => setDisplayName(e.target.value)}
                              placeholder="e.g. Aarav Sharma"
                              className="w-full h-11 px-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none font-body text-body-md text-light-on-surface"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                              <label
                                className="font-label text-label-md text-light-on-surface-variant"
                                htmlFor="signup-username"
                              >
                                Handle (optional)
                              </label>
                              <input
                                id="signup-username"
                                type="text"
                                value={username}
                                onChange={(e) =>
                                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                                }
                                placeholder="aarav_indore"
                                className="w-full h-11 px-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none font-body text-body-md text-light-on-surface"
                              />
                            </div>

                            <div className="flex flex-col gap-1">
                              <span className="font-label text-label-md text-light-on-surface-variant">
                                Role in City
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsSeller((v) => !v)}
                                className={`h-11 px-3 rounded-lg border font-label text-label-md flex items-center justify-between transition-colors ${
                                  isSeller
                                    ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary/40'
                                    : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant/60'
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
                        <div className="flex flex-col gap-1">
                          <label
                            className="font-label text-label-md text-light-on-surface-variant"
                            htmlFor="email-input"
                          >
                            Verified Private Email *
                          </label>
                          <div className="relative">
                            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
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
                              className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none font-body text-body-md text-light-on-surface"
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
                        className="w-full h-11 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50"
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
                          <label
                            className="font-label text-label-md text-light-on-surface-variant"
                            htmlFor="otp-input"
                          >
                            Email Verification Code
                          </label>
                          <button
                            type="button"
                            onClick={() => setStep('email')}
                            className="font-label text-label-md text-light-primary hover:underline"
                          >
                            Change email
                          </button>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          We sent a 6-digit code to <strong className="text-light-on-surface">{email}</strong>
                        </p>
                        <input
                          id="otp-input"
                          type="text"
                          required
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter 6-digit code"
                          className="w-full h-12 px-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none text-base text-center tracking-[0.4em] text-light-on-surface tabular-nums"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={otp.length !== 6 || verifyEmailOtpMutation.isPending}
                        className="w-full h-11 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50"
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
                        onClick={() =>
                          sendEmailOtpMutation.mutate({
                            emailStr: email.trim().toLowerCase(),
                            purpose: authMode,
                          })
                        }
                        className="font-label text-label-md text-light-primary hover:underline self-center"
                      >
                        {sendEmailOtpMutation.isPending ? 'Resending...' : 'Resend verification code'}
                      </button>
                    </form>
                  )}

                  {/* Privacy Promise Note */}
                  <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant/40 flex items-start gap-2 font-body text-[12px] text-light-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-light-primary shrink-0 mt-0.5">
                      lock
                    </span>
                    <span>
                      Dual Identity Protection: Your verified email stays inside your private vault while allowing named or anonymous civic speech.
                    </span>
                  </div>

                  {/* Single Instant Demo User Button (Dhanush) */}
                  <div className="pt-2 border-t border-light-outline-variant/40 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        demoLoginMutation.mutate({
                          mobile: '9111122222',
                          otp: '123456',
                          city: selectedCity,
                        });
                      }}
                      disabled={demoLoginMutation.isPending}
                      className="w-full min-h-[42px] px-4 rounded-full bg-light-error hover:opacity-95 text-light-on-error font-label text-label-md flex items-center justify-center gap-2 transition disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[17px]">person</span>
                      <span>
                        {demoLoginMutation.isPending
                          ? 'Entering Demo Session...'
                          : 'Login as Demo User'}
                      </span>
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* Strategic Report Chapter Directory (Visual Gateway Cards) */}
            <section className="flex flex-col gap-5 pt-4 border-t border-light-outline-variant/50">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
                <div>
                  <span className="font-label text-label-md text-light-primary">
                    Strategic Product &amp; Business Architecture
                  </span>
                  <h2 className="font-headline text-headline-lg text-light-on-surface mt-0.5">
                    Explore the full CityClove blueprint
                  </h2>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  4 dedicated views · Interactive product &amp; business documentation
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  to="/idea"
                  className="group p-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 hover:border-light-primary transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="w-10 h-10 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">lightbulb</span>
                    </div>
                    <h3 className="font-headline text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
                      Current Idea &amp; Thesis
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Why fragmented city chatter becomes organized local news, polls, and real-time civic pulse.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary">
                    <span>Open Idea</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </span>
                </Link>

                <Link
                  to="/plans"
                  className="group p-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 hover:border-light-primary transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <img
                      src="/hero-cityclove.jpg"
                      alt="Neighborhood storefronts and ward commerce"
                      className="w-full h-24 rounded-lg object-cover border border-light-outline-variant/40 mb-1"
                    />
                    <h3 className="font-headline text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
                      Next Plans &amp; 3-Phase GTM
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      News Portal partnerships, contributor coupon rewards, risk engineering, and Phase 1–3 rollout.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary">
                    <span>View Roadmap</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </span>
                </Link>

                <Link
                  to="/trust"
                  className="group p-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 hover:border-light-primary transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <img
                      src="/images/dual-identity-tiles.jpg"
                      alt="Dual Identity Vault architecture tiles"
                      className="w-full h-24 rounded-lg object-cover border border-light-outline-variant/40 mb-1"
                    />
                    <h3 className="font-headline text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
                      Identity, Trust &amp; UX
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Private verified vault + public handles, Trust Score tiers, and City-First design philosophy.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary">
                    <span>Inspect Trust</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </span>
                </Link>

                <Link
                  to="/investors"
                  className="group p-5 rounded-xl bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant/60 hover:border-dark-primary transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="w-10 h-10 rounded-lg bg-dark-primary-container/20 text-dark-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">trending_up</span>
                    </div>
                    <h3 className="font-headline text-title-md text-dark-on-surface group-hover:text-dark-primary transition-colors">
                      Investor Brief &amp; Moat
                    </h3>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      Hyperlocal network effects, daily civic-to-commerce flywheel, and multi-city rollout model.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-dark-primary">
                    <span>Open Brief</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </span>
                </Link>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-light-outline-variant/50 bg-light-surface-container-lowest mt-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-light-on-surface-variant">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="CityClove" className="w-5 h-5 rounded-xs object-cover" />
            <span className="font-headline font-semibold text-light-on-surface">CityClove</span>
            <span>·</span>
            <span>cityclove.com — Hyperlocal City Infrastructure</span>
          </div>
          <div className="flex items-center gap-4">
            {NAV_PAGES.map((p) => (
              <Link key={p.path} to={p.path} className="hover:text-light-primary transition-colors">
                {p.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Onboarding;
