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
    { path: ROUTES.CITY_HALL, icon: 'chat', label: 'City Hall' },
    { path: `/profile/${user?.username}`, icon: 'person', label: 'Profile' },
  ];

  return (
    <nav
      className={`md:hidden bg-surface-container-lowest fixed bottom-0 left-0 right-0 w-full z-[9999] rounded-t-xl shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex justify-around items-center px-2 pt-2 ${className}`}
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
    >
      {navLinks.map((link) => (
        <NavLink
          key={link.label}
          to={link.path}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all duration-200 ${
              isActive
                ? 'bg-primary-container text-on-primary-container scale-105'
                : 'text-on-surface-variant hover:bg-surface-variant/30'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: `'FILL' ${isActive ? 1 : 0}` }}
              >
                {link.icon}
              </span>
              <span className="font-label-sm text-[10px] mt-1 font-semibold">{link.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

export default MobileNav;
