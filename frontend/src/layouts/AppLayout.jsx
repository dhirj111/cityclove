import React, { useEffect } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import Header from './Header';
import MobileNav from './MobileNav';
import ComposeModal from '../components/feed/ComposeModal';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import { CITIES, ROUTES } from '../utils/constants';

const PUBLIC_LANDING_PATHS = ['/', '/idea', '/plans', '/trust', '/investors'];

const AppLayout = () => {
  const { user, isAuthenticated, isInitializing, initAuth } = useAuthStore();
  const { isComposeModalOpen, activeCity, setCity, openComposeModal } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();
  const isPublicLanding = PUBLIC_LANDING_PATHS.includes(location.pathname);

  useEffect(() => {
    if (isInitializing) {
      initAuth();
    }
  }, [isInitializing, initAuth]);

  useEffect(() => {
    if (!isInitializing && !isAuthenticated && !isPublicLanding) {
      navigate('/');
    }
    if (!isInitializing && isAuthenticated && !activeCity && !isPublicLanding) {
      navigate('/');
    }
  }, [isInitializing, isAuthenticated, activeCity, navigate, isPublicLanding]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-light-surface-container-lowest flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-light-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isPublicLanding) {
    return <Outlet />;
  }

  const cityList = Object.values(CITIES || { INDORE: 'Indore', BHOPAL: 'Bhopal', UJJAIN: 'Ujjain', DEWAS: 'Dewas' });
  const isWideWorkspace =
    location.pathname === ROUTES.MESSAGES ||
    location.pathname === ROUTES.CITY_HALL ||
    location.pathname.startsWith('/shop');

  return (
    <div className="bg-light-surface-container-lowest md:bg-light-background text-light-on-surface font-body antialiased min-h-screen relative pb-[84px] md:pb-0 overflow-x-clip flex flex-col">
      <Header />

      {/* Responsive Desktop + Mobile Shell */}
      <div className="w-full max-w-[1280px] mx-auto flex-1 md:grid md:grid-cols-12 md:gap-gutter-lg md:px-gutter-lg">
        {/* Desktop Left Rail: City Switcher & Quick Navigation */}
        <aside className="hidden lg:block lg:col-span-3 pt-gutter-md pb-gutter-lg">
          <div className="sticky top-[80px] flex flex-col gap-gutter-md">
            {/* Active City Switcher */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md">
              <div className="flex items-center justify-between mb-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                  Active City
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
                  <span className="w-2 h-2 rounded-full bg-brand-clover animate-pulse" />
                  Live
                </span>
              </div>
              <div className="grid grid-cols-2 gap-gutter-xs">
                {cityList.map((city) => {
                  const selected = activeCity?.toLowerCase() === city.toLowerCase();
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setCity(city)}
                      className={`min-h-[36px] px-gutter-12 rounded-full font-label text-label-md transition duration-tap-feedback ease-tap-feedback active:scale-95 ${
                        selected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container-high'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider mb-1">
                CityClove Network
              </span>
              <Link
                to={ROUTES.SEARCH}
                className="flex items-center gap-gutter-sm px-gutter-12 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary">search</span>
                <span>Explore & Search</span>
              </Link>
              <Link
                to={ROUTES.ROOMS}
                className="flex items-center gap-gutter-sm px-gutter-12 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary">groups</span>
                <span>Neighborhood Rooms</span>
              </Link>
              <Link
                to={ROUTES.CITY_HALL}
                className="flex items-center gap-gutter-sm px-gutter-12 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary">account_balance</span>
                <span>City Hall Live</span>
              </Link>
              <Link
                to={`/profile/${user?.username}`}
                className="flex items-center gap-gutter-sm px-gutter-12 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary">storefront</span>
                <span>My Storefronts</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Center Editorial Stream (Expands on Inbox, City Hall & Shop routes) */}
        <main
          className={`w-full bg-light-surface-container-lowest md:border-x md:border-light-outline-variant/60 min-h-full ${
            isWideWorkspace ? 'md:col-span-12 lg:col-span-9' : 'md:col-span-8 lg:col-span-6'
          }`}
        >
          <Outlet />
        </main>

        {/* Desktop Right Rail: Civic Pulse & Producer Connect */}
        {!isWideWorkspace && (
          <aside className="hidden md:block md:col-span-4 lg:col-span-3 pt-gutter-md pb-gutter-lg">
          <div className="sticky top-[80px] flex flex-col gap-gutter-md">
            <div className="bg-light-surface-container-low rounded-md border border-light-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-lg text-light-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  eco
                </span>
                <h2 className="font-headline text-title-md text-light-on-surface">
                  Hyperlocal Civic &amp; Commerce
                </h2>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Report ward issues on the live satellite map, discover local farmers, dairy suppliers, kirana stores, and MSMEs in{' '}
                <span className="font-semibold text-light-primary">{activeCity || 'Indore'}</span>.
              </p>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => openComposeModal()}
                  className="mt-1 inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 active:scale-95 transition"
                >
                  <span className="material-symbols-outlined text-title-md" style={{ fontVariationSettings: "'FILL' 1" }}>
                    add_circle
                  </span>
                  <span>Post City Update</span>
                </button>
              )}
            </div>

            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                Local Producer Directory
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Switch your profile to a Seller account to list milk supply, vegetable farms, kirana, or MSME shops on the ward map.
              </p>
              <Link
                to={`/profile/${user?.username}`}
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md hover:opacity-90 transition"
              >
                <span className="material-symbols-outlined text-title-md">storefront</span>
                <span>Manage Seller Profile</span>
              </Link>
            </div>
          </div>
        </aside>
        )}
      </div>

      <MobileNav className="md:hidden" />

      {/* Global Modals */}
      {isComposeModalOpen && <ComposeModal />}
    </div>
  );
};

export default AppLayout;
