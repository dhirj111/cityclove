import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';
import { CITY_COLORS, CITY_TAGLINES, ROUTES } from '../utils/constants';

const Sidebar = ({ className = '' }) => {
  const { activeCity, openComposeModal } = useUIStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const cityColor = activeCity ? CITY_COLORS[activeCity] : CITY_COLORS.Indore;

  const NAV_ITEMS = [
    { label: 'Feed', path: ROUTES.FEED, icon: 'home' },
    { label: 'City Hall', path: ROUTES.CITY_HALL, icon: 'account_balance' },
    { label: 'Rooms', path: ROUTES.ROOMS, icon: 'groups' },
    { label: 'Search', path: ROUTES.SEARCH, icon: 'search' },
    { label: 'Notifications', path: ROUTES.NOTIFICATIONS, icon: 'notifications' },
    { label: 'Profile', path: `/profile/${user?.username}`, icon: 'person' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={`fixed left-0 top-0 bottom-0 w-64 lg:w-72 bg-bg-surface border-r border-border-default z-40 flex flex-col ${className}`}>
      {/* Brand & City Context */}
      <div className="p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <img
            src="/logo.png"
            alt="CityClove Logo"
            className="w-8 h-8 rounded-lg object-cover border border-border-subtle"
          />
          <h1 className="text-xl font-bold tracking-tight text-white">
            CityClove<span style={{ color: cityColor }}>.</span>
          </h1>
        </div>
        {activeCity && (
          <div className="flex flex-col mt-2">
            <span className="text-sm font-semibold" style={{ color: cityColor }}>{activeCity}</span>
            <span className="text-xs text-text-muted">{CITY_TAGLINES[activeCity]}</span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors font-medium text-sm ${
                isActive
                  ? 'bg-bg-raised text-white border border-border-subtle'
                  : 'text-text-secondary hover:bg-bg-raised/50 hover:text-text-primary'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}

        {user?.role === 'publisher' && (
          <NavLink
            to={ROUTES.PUBLISHER}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors font-medium text-sm mt-3 border border-publisher/30 text-publisher hover:bg-publisher/10 ${
                isActive ? 'bg-publisher/20' : ''
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]">newspaper</span>
            <span>Publisher Portal</span>
          </NavLink>
        )}
      </nav>

      {/* Compose Button (Desktop) */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => openComposeModal()}
          className="w-full py-3 rounded-lg text-white font-semibold flex justify-center items-center gap-2 transition-opacity hover:opacity-95"
          style={{ backgroundColor: cityColor }}
        >
          <span className="material-symbols-outlined text-[18px]">edit_square</span>
          <span>New Post</span>
        </button>
      </div>

      {/* User Mini Profile */}
      <div className="p-4 border-t border-border-default mt-auto">
        {user ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate(`/profile/${user.username}`)}>
              <img src={user.avatar} alt="Avatar" className="w-9 h-9 rounded-lg border border-border-subtle bg-bg-raised object-cover" />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-white leading-tight">{user.displayName || user.username}</span>
                <span className="text-xs text-text-muted leading-tight">@{user.username}</span>
              </div>
            </div>
            <button onClick={handleLogout} className="text-text-muted hover:text-danger p-2 transition-colors" title="Logout">
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default Sidebar;
