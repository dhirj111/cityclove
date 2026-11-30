import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import apiClient from '../api/axios';
import { CITIES } from '../utils/constants';

const CITIES_DATA = [
  { id: 'Indore', name: 'Indore', icon: 'location_city', activeClass: 'bg-primary text-on-primary', idleClass: 'bg-primary-container text-on-primary-container' },
  { id: 'Bhopal', name: 'Bhopal', icon: 'account_balance', activeClass: 'bg-primary text-on-primary', idleClass: 'bg-secondary-fixed text-on-secondary-fixed' },
  { id: 'Ujjain', name: 'Ujjain', icon: 'temple_hindu', activeClass: 'bg-primary text-on-primary', idleClass: 'bg-tertiary-fixed text-on-tertiary-fixed-variant' },
  { id: 'Dewas', name: 'Dewas', icon: 'factory', activeClass: 'bg-primary text-on-primary', idleClass: 'bg-primary-fixed text-on-primary-fixed' }
];

const Onboarding = () => {
  const [selectedCity, setSelectedCity] = useState('Indore');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone'); // phone, otp
  const [otp, setOtp] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  
  const { setCity } = useUIStore();
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const sendOtpMutation = useMutation({
    mutationFn: (phoneStr) => apiClient.post('/auth/request-otp', { mobile: phoneStr }),
    onError: (err) => {
      console.error('Send OTP Error:', err);
      setErrorMsg(err.message || err.error || 'Failed to send OTP. Please try again.');
    }
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (data) => apiClient.post('/auth/verify-otp', data),
    onSuccess: (data) => {
      setAuth(data.data.user, data.data.accessToken);
      setCity(selectedCity);
      navigate('/feed');
    },
    onError: (err) => {
      console.error('Verify OTP Error:', err);
      setErrorMsg(err.message || err.error || 'Invalid OTP. Please try again.');
    }
  });

  const handlePhoneSubmit = (e) => {
    e.preventDefault();
    if (phone.length !== 10) return;
    setErrorMsg('');
    sendOtpMutation.mutate(phone, {
      onSuccess: () => {
        setStep('otp');
        setErrorMsg('');
      }
    });
  };

  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setErrorMsg('');
    verifyOtpMutation.mutate({ mobile: phone, otp, city: selectedCity });
  };

  useEffect(() => {
    // Auto-focus the input on desktop for faster onboarding
    if (window.innerWidth > 768) {
      document.getElementById('phone-input')?.focus();
    }
  }, [step]);

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col font-body-md antialiased selection:bg-primary-fixed-dim selection:text-on-primary-fixed">
      <main className="flex-1 w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 flex flex-col items-center justify-center relative">
        {/* Subtle Background Glow Elements (Atmospheric) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary-fixed-dim/20 rounded-full blur-[100px] -z-10 pointer-events-none"></div>
        
        {/* Brand Identifier */}
        <div className="mb-10 font-headline-md text-headline-md text-primary tracking-tight flex items-center gap-2">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>waves</span>
          CityClove
        </div>

        {/* Main Intent Heading */}
        <h1 className="font-display-lg text-display-lg text-center mb-12 max-w-2xl text-on-surface">
          Select your city
        </h1>

        {/* High-End Bento Grid for City Selection */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 w-full max-w-4xl mb-14" id="city-selection-grid">
          {CITIES_DATA.map((city) => {
            const isActive = selectedCity === city.id;
            return (
              <button 
                key={city.id}
                onClick={() => setSelectedCity(city.id)}
                className={`city-card group relative bg-surface-container-lowest rounded-[16px] p-6 flex flex-col items-center justify-center gap-4 cursor-pointer glass-shadow transition-all duration-300 hover:-translate-y-1 active:scale-95 text-left w-full ${
                  isActive ? 'ring-2 ring-primary' : 'ring-1 ring-transparent hover:ring-outline-variant hover:glass-shadow-hover'
                }`}
              >
                <div className={`absolute inset-0 bg-primary/5 rounded-[16px] transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}></div>
                
                <div className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-md transition-colors duration-300 ${
                  isActive ? city.activeClass : `${city.idleClass} group-hover:bg-primary group-hover:text-on-primary`
                }`}>
                  <span className="material-symbols-outlined" style={{ fontSize: '32px', fontVariationSettings: "'FILL' 1" }}>{city.icon}</span>
                </div>
                
                <span className="font-headline-md text-headline-md text-on-surface relative">{city.name}</span>
                
                <div className={`absolute top-4 right-4 w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>check</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Login Input Section */}
        <div className="w-full max-w-md flex flex-col gap-6 transform transition-all duration-500 translate-y-0 opacity-100" id="login-section">
          {errorMsg && (
            <div className="p-4 rounded-xl bg-error-container text-on-error-container border border-error/20 flex items-start gap-3 shadow-sm animate-shake">
              <span className="material-symbols-outlined text-error mt-0.5">error</span>
              <div className="font-body-md text-body-md">{errorMsg}</div>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="phone-input">Phone Number</label>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-body-lg text-body-lg text-on-surface-variant z-10 pointer-events-none">+91</span>
                  <input 
                    id="phone-input"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Enter your number"
                    className="w-full h-[56px] pl-[52px] pr-4 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-4 focus:ring-primary-fixed-dim/50 transition-all outline-none font-body-lg text-body-lg text-on-surface glass-shadow hover:border-outline"
                  />
                </div>
              </div>
              
              <button 
                type="submit" 
                disabled={phone.length !== 10 || sendOtpMutation.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {sendOtpMutation.isPending ? 'Sending...' : 'Continue'}
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>

              {/* Instant 1-Click Direct Demo Login */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center gap-2">
                  <div className="h-px bg-outline-variant/40 flex-1" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Instant 1-Click Login</span>
                  <div className="h-px bg-outline-variant/40 flex-1" />
                </div>

                {/* Direct Button for Demo User */}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    verifyOtpMutation.mutate({ mobile: '9876543210', otp: '123456', city: selectedCity });
                  }}
                  disabled={verifyOtpMutation.isPending}
                  className="w-full py-3 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-primary/30 text-primary text-sm font-bold flex items-center justify-between transition-all hover:-translate-y-0.5 active:scale-98 shadow-sm group"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-sm font-bold shadow-xs">⚡</span>
                    <div className="text-left">
                      <div className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">Direct Login as Demo User</div>
                      <div className="text-[10px] text-on-surface-variant font-normal">@pulse_indore · Admin & Publisher</div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-sm text-primary">login</span>
                </button>

                {/* Direct Button for Dhanush */}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    verifyOtpMutation.mutate({ mobile: '9111122222', otp: '123456', city: selectedCity });
                  }}
                  disabled={verifyOtpMutation.isPending}
                  className="w-full py-3 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-emerald-500/30 text-emerald-600 text-sm font-bold flex items-center justify-between transition-all hover:-translate-y-0.5 active:scale-98 shadow-sm group"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold shadow-xs">👤</span>
                    <div className="text-left">
                      <div className="text-xs font-bold text-on-surface group-hover:text-emerald-600 transition-colors">Direct Login as Dhanush</div>
                      <div className="text-[10px] text-on-surface-variant font-normal">@dhanush · Citizen & Reviewer</div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-sm text-emerald-600">login</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="otp-input">Verification Code</label>
                <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">Sent to +91 {phone} <button type="button" onClick={() => setStep('phone')} className="text-primary hover:underline ml-1">Edit</button></p>
                <div className="relative group">
                  <input 
                    id="otp-input"
                    type="text"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full h-[56px] px-4 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-4 focus:ring-primary-fixed-dim/50 transition-all outline-none font-body-lg text-body-lg text-center tracking-[0.5em] text-on-surface glass-shadow hover:border-outline"
                  />
                </div>
              </div>
              
              <button 
                type="submit" 
                disabled={otp.length !== 6 || verifyOtpMutation.isPending}
                className="btn-primary disabled:opacity-50"
              >
                {verifyOtpMutation.isPending ? 'Verifying...' : 'Verify & Enter City'}
                <span className="material-symbols-outlined">login</span>
              </button>

              <div className="flex justify-between items-center text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setOtp('123456')}
                  className="text-primary hover:underline font-bold"
                >
                  ⚡ Auto-fill Demo Code (123456)
                </button>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="text-on-surface-variant hover:underline"
                >
                  Back to number
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default Onboarding;
