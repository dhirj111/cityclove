import React from 'react';
import { NavLink } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { ROUTES } from '../utils/constants';

const MobileNav = ({ className = '' }) => {
  const { user } = useAuthStore();

  const navLinks = [
    { path: ROUTES.FEED, icon: 'home', label: 'Home' },
    { path: ROUTES.MESSAGES, icon: 'mail', label: 'Inbox' },
    { path: ROUTES.ROOMS, icon: 'groups', label: 'Rooms' },
    { path: ROUTES.CITY_HALL, icon: 'account_balance', label: 'City Hall' },
    { path: `/profile/${user?.username}`, icon: 'account_circle', label: 'Profile' },
  ];

  return (
    <nav
      className={`md:hidden bg-light-surface-container-lowest/95 backdrop-blur-xl border-t border-light-outline-variant/60 fixed bottom-0 left-0 right-0 w-full z-[9999] flex justify-around items-center px-gutter-sm pt-gutter-sm ${className}`}
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
    >
      {navLinks.map((link) => (
        <NavLink
          key={link.label}
          to={link.path}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center min-w-[56px] transition duration-tab-switch ease-tab-switch active:scale-95 ${
              isActive
                ? 'text-light-primary font-semibold'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div
                className={`px-3.5 py-1 rounded-full flex items-center justify-center transition-colors ${
                  isActive ? 'bg-light-secondary-container/70 text-light-primary' : ''
                }`}
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  {link.icon}
                </span>
              </div>
              <span className="font-label text-[11px] mt-0.5 leading-tight">{link.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileNav;
