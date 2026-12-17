import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/axios';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import { ROUTES } from '../utils/constants';

export const CloverMark = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="2.2" fill="#4EDEA3" />
    <circle cx="12" cy="5.5" r="2.4" stroke="#10B981" strokeWidth="1.8" />
    <circle cx="12" cy="18.5" r="2.4" stroke="#10B981" strokeWidth="1.8" />
    <circle cx="5.5" cy="12" r="2.4" stroke="#10B981" strokeWidth="1.8" />
    <circle cx="18.5" cy="12" r="2.4" stroke="#10B981" strokeWidth="1.8" />
    <path
      d="M12 7.9V9.8M12 14.2V16.1M7.9 12H9.8M14.2 12H16.1"
      stroke="#4EDEA3"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const Header = () => {
  const { user, isAuthenticated } = useAuthStore();
  const { activeCity, openComposeModal } = useUIStore();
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
    { path: ROUTES.MESSAGES, icon: 'mail', label: 'Inbox' },
    { path: ROUTES.ROOMS, icon: 'groups', label: 'Rooms' },
    { path: ROUTES.CITY_HALL, icon: 'chat', label: 'City Hall' },
    { path: `/profile/${user?.username}`, icon: 'person', label: 'Profile' },
  ];

  const cityLabel = (activeCity || 'indore').toLowerCase();

  return (
    <header className="sticky top-0 w-full z-40 bg-light-surface-container-lowest/90 backdrop-blur-xl border-b border-light-outline-variant/60 pt-safe">
      {/* Mobile Top Brand Bar */}
      <div className="flex items-center justify-between gap-gutter-sm px-gutter-md h-16 w-full md:hidden">
        <Link
          to={ROUTES.FEED}
          className="inline-flex items-center gap-gutter-sm min-h-[44px] min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
        >
          <div className="w-8 h-8 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/80 flex items-center justify-center shrink-0">
            <CloverMark size={20} />
          </div>
          <div className="flex items-baseline gap-gutter-xs min-w-0">
            <span className="font-headline text-headline-md tracking-tight text-light-on-surface shrink-0">
              CityClove
            </span>
            <span className="font-script text-script-sm text-light-primary text-[18px] shrink-0">
              {cityLabel}
            </span>
          </div>
        </Link>

        {/* Top-Right Actions: Attractive Icon-Only Post + Solid Notification Bell */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => openComposeModal()}
              aria-label="New Post"
              title="Create Post"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary text-light-on-primary shadow-sm transition duration-tap-feedback ease-tap-feedback hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                edit_square
              </span>
            </button>
          )}

          <Link
            to={ROUTES.NOTIFICATIONS}
            aria-label="Notifications"
            className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full transition duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              location.pathname === ROUTES.NOTIFICATIONS
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container-high'
            }`}
          >
            <span
              className="material-symbols-outlined text-title-lg"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-light-error text-light-on-error text-[10px] font-bold border-2 border-light-surface-container-lowest">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Desktop Header Bar */}
      <div className="hidden md:flex justify-between items-center px-gutter-md lg:px-gutter-lg h-16 max-w-[1280px] mx-auto w-full gap-gutter-sm">
        {/* Left: Brand */}
        <Link
          to={ROUTES.FEED}
          className="inline-flex items-center gap-gutter-sm min-h-[44px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
        >
          <div className="w-9 h-9 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/80 flex items-center justify-center shrink-0">
            <CloverMark size={22} />
          </div>
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-headline text-headline-md tracking-tight text-light-on-surface">
              CityClove
            </span>
            <span className="font-script text-script-sm text-light-primary text-[18px]">
              {cityLabel}
            </span>
          </div>
        </Link>

        {/* Center: Horizontal Pill Navigation */}
        <nav className="flex items-center gap-0.5 lg:gap-gutter-xs bg-light-surface-container-low p-1 rounded-full border border-light-outline-variant/40">
          {navLinks.map((link) => {
            const isActive =
              location.pathname === link.path ||
              (link.path.startsWith('/profile') && location.pathname.startsWith('/profile'));
            return (
              <Link
                key={link.label}
                to={link.path}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 lg:px-gutter-md rounded-full font-label text-label-sm lg:text-label-md whitespace-nowrap transition duration-tab-switch ease-tab-switch active:scale-95 ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-high/60'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[17px]"
                  style={{ fontVariationSettings: `'FILL' ${isActive ? 1 : 0}` }}
                  aria-hidden="true"
                >
                  {link.icon}
                </span>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Attractive Icon-Only Post + Notifications */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => openComposeModal()}
              aria-label="New Post"
              title="Create Post"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary text-light-on-primary shadow-sm transition duration-tap-feedback ease-tap-feedback hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                edit_square
              </span>
            </button>
          )}

          <Link
            to={ROUTES.NOTIFICATIONS}
            aria-label="Notifications"
            className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full transition duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              location.pathname === ROUTES.NOTIFICATIONS
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container-high'
            }`}
            title="Alerts & Notifications"
          >
            <span
              className="material-symbols-outlined text-title-lg"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-light-error text-light-on-error text-[10px] font-bold border-2 border-light-surface-container-lowest">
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
