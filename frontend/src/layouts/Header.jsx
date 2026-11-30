import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/axios';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import { ROUTES } from '../utils/constants';

const Header = () => {
  const { user, isAuthenticated } = useAuthStore();
  const { activeCity } = useUIStore();
  const location = useLocation();

  const { data: unreadData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications/unread-count');
      return res.data?.count || 0;
    },
    enabled: !!isAuthenticated,
    refetchInterval: 15000,
  });

  const unreadCount = unreadData || 0;

  const navLinks = [
    { path: ROUTES.FEED, icon: 'home', label: 'Home' },
    { path: ROUTES.MESSAGES, icon: 'mail', label: 'Messages' },
    { path: ROUTES.ROOMS, icon: 'groups', label: 'Rooms' },
    { path: ROUTES.CITY_HALL, icon: 'chat', label: 'City Hall', fill: 1 },
    { path: `/profile/${user?.username}`, icon: 'person', label: 'Profile' },
  ];

  return (
    <header className="sticky top-0 w-full z-40 bg-surface shadow-[0_4px_20px_rgba(0,0,0,0.05)] pt-safe">
      
      {/* Mobile View */}
      <div className="flex justify-between items-center px-margin-mobile py-4 w-full md:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-surface-variant shadow-sm">
            <img 
              alt="User Profile" 
              className="w-full h-full object-cover" 
              src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=guest'} 
            />
          </div>
          <div>
            <h1 className="font-headline-md text-headline-md-mobile font-bold text-primary">CityClove</h1>
            {location.pathname === ROUTES.CITY_HALL && (
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-2 h-2 rounded-full bg-green-500 pulse-dot"></div>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Live Chat</span>
              </div>
            )}
          </div>
        </div>

        {/* Top Right Mobile Controls: Alerts + Location */}
        <div className="flex items-center gap-1">
          <Link
            to={ROUTES.NOTIFICATIONS}
            className={`relative p-2 rounded-full transition-all flex items-center justify-center ${
              location.pathname === ROUTES.NOTIFICATIONS
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-variant/50 active:scale-95'
            }`}
            title="Alerts & Notifications"
          >
            <span
              className="material-symbols-outlined text-2xl"
              style={{ fontVariationSettings: `'FILL' ${location.pathname === ROUTES.NOTIFICATIONS ? 1 : 0}` }}
            >
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-3.5 min-w-3.5 px-0.5 items-center justify-center rounded-full bg-error text-on-error text-[9px] font-bold border-2 border-surface">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <button className="p-2 text-primary hover:bg-surface-variant/50 transition-colors rounded-full active:scale-95 flex items-center justify-center">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
          </button>
        </div>
      </div>

      {/* Desktop View Header Navigation */}
      <div className="hidden md:flex justify-between items-center px-margin-desktop py-4 max-w-container-max mx-auto w-full">
        
        {/* Left: Branding */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden border border-surface-variant shadow-sm">
            <img 
              alt="User Profile" 
              className="w-full h-full object-cover" 
              src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=guest'} 
            />
          </div>
          <div>
            <h1 className="font-headline-md text-headline-md font-bold text-primary">CityClove</h1>
          </div>
        </div>

        {/* Center: Desktop Navigation Links */}
        <nav className="flex items-center gap-2 lg:gap-6">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path || (link.path.startsWith('/profile') && location.pathname.startsWith('/profile'));
            return (
              <Link 
                key={link.label}
                to={link.path}
                className={`flex flex-col items-center justify-center px-4 py-2 rounded-xl transition-all duration-150 ${
                  isActive 
                    ? 'bg-primary-container text-on-primary-container font-bold active:scale-95' 
                    : 'text-on-surface-variant hover:bg-surface-variant/50'
                }`}
              >
                <span className="material-symbols-outlined mb-1" style={{ fontVariationSettings: `'FILL' ${isActive || link.fill ? 1 : 0}` }}>
                  {link.icon}
                </span>
                <span className="font-label-md text-label-md">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Location & Top Right Alerts Button */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant/30">
            <div className="w-2.5 h-2.5 rounded-full bg-primary pulse-dot"></div>
            <span className="font-label-md text-label-md text-on-surface-variant font-bold capitalize">{activeCity || 'Global'}</span>
          </div>

          <Link
            to={ROUTES.NOTIFICATIONS}
            className={`relative p-2.5 rounded-full transition-all flex items-center justify-center ${
              location.pathname === ROUTES.NOTIFICATIONS
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary active:scale-95'
            }`}
            title="Alerts & Notifications"
          >
            <span
              className="material-symbols-outlined text-2xl"
              style={{ fontVariationSettings: `'FILL' ${location.pathname === ROUTES.NOTIFICATIONS ? 1 : 0}` }}
            >
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-error text-on-error text-[10px] font-bold border-2 border-surface animate-pulse">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
