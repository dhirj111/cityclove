import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';
import { CITY_COLORS, CITY_TAGLINES, ROUTES } from '../utils/constants';

const Sidebar = ({ className = '' }) => {
  const { activeCity, openComposeModal } = useUIStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const cityColor = activeCity ? CITY_COLORS[activeCity] : CITY_COLORS.Indore;

  const NAV_ITEMS = [
    { label: 'Feed', path: ROUTES.FEED, icon: '🏠' },
    { label: 'City Hall', path: ROUTES.CITY_HALL, icon: '🏛️' },
    { label: 'Rooms', path: ROUTES.ROOMS, icon: '💬' },
    { label: 'Search', path: ROUTES.SEARCH, icon: '🔍' },
    { label: 'Notifications', path: ROUTES.NOTIFICATIONS, icon: '🔔' },
    { label: 'Profile', path: `/profile/${user?.username}`, icon: '👤' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={`fixed left-0 top-0 bottom-0 w-64 lg:w-72 bg-bg-surface border-r border-border-default z-40 flex flex-col ${className}`}>
      
      {/* Brand & City Context */}
      <div className="p-6">
        <h1 className="text-2xl font-black tracking-tight text-white mb-1">
          CityClove<span style={{ color: cityColor }}>.</span>
        </h1>
        {activeCity && (
          <div className="flex flex-col mt-2">
            <span className="text-sm font-bold" style={{ color: cityColor }}>{activeCity}</span>
            <span className="text-xs text-text-muted">{CITY_TAGLINES[activeCity]}</span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 font-semibold text-sm ${
                isActive 
                  ? 'bg-bg-raised text-white shadow-sm border border-border-subtle' 
                  : 'text-text-secondary hover:bg-bg-raised/50 hover:text-text-primary'
              }`
            }
          >
            <span className="text-xl opacity-80">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {user?.role === 'publisher' && (
          <NavLink
            to={ROUTES.PUBLISHER}
            className={({ isActive }) =>
              `flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 font-semibold text-sm mt-4 border border-publisher/30 text-publisher hover:bg-publisher/10 ${
                isActive ? 'bg-publisher/20' : ''
              }`
            }
          >
            <span className="text-xl opacity-80">🗞️</span>
            Publisher Portal
          </NavLink>
        )}
      </nav>

      {/* Compose Button (Desktop) */}
      <div className="p-4">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => openComposeModal()}
          className="w-full py-4 rounded-2xl text-white font-bold shadow-glow flex justify-center items-center gap-2"
          style={{ background: `linear-gradient(135deg, ${cityColor} 0%, #1A1A24 200%)` }}
        >
          <span className="text-lg">✍️</span> New Post
        </motion.button>
      </div>

      {/* User Mini Profile */}
      <div className="p-4 border-t border-border-default mt-auto">
        {user ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate(`/profile/${user.username}`)}>
              <img src={user.avatar} alt="Avatar" className="w-10 h-10 rounded-full border border-border-subtle bg-bg-raised" />
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white leading-tight">{user.displayName || user.username}</span>
                <span className="text-xs text-text-muted leading-tight">@{user.username}</span>
              </div>
            </div>
            <button onClick={handleLogout} className="text-text-muted hover:text-danger p-2 transition-colors" title="Logout">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            </button>
          </div>
        ) : null}
      </div>

    </div>
  );
};

export default Sidebar;
