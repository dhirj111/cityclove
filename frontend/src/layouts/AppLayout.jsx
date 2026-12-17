import React, { useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import ComposeModal from '../components/feed/ComposeModal';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';

const AppLayout = () => {
  const { isAuthenticated, isInitializing, initAuth } = useAuthStore();
  const { isComposeModalOpen, activeCity } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isInitializing) {
      initAuth();
    }
  }, [isInitializing, initAuth]);

  useEffect(() => {
    // If not initializing and not authenticated, redirect to onboarding if trying to access protected routes
    if (!isInitializing && !isAuthenticated && location.pathname !== '/') {
      navigate('/');
    }
    // If authenticated but no city selected, go to onboarding (which handles city selection)
    if (!isInitializing && isAuthenticated && !activeCity && location.pathname !== '/') {
      navigate('/');
    }
  }, [isInitializing, isAuthenticated, activeCity, navigate, location.pathname]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Hide sidebar/header on purely public/onboarding pages if needed
  if (location.pathname === '/') {
    return <Outlet />;
  }

  return (
    <div className="bg-surface text-on-surface font-body-md antialiased min-h-screen relative pb-[88px] md:pb-0 overflow-x-hidden">
      <Header />

      {/* Main Content Canvas */}
      <main className="w-full max-w-container-max mx-auto md:grid md:grid-cols-12 md:gap-gutter md:px-margin-desktop pt-4">
        {/* Center Content Column */}
        <div className="md:col-span-8 lg:col-span-6 md:col-start-3 lg:col-start-4">
          <Outlet />
        </div>
      </main>

      <MobileNav className="md:hidden" />

      {/* Global Modals */}
      {isComposeModalOpen && <ComposeModal />}
    </div>
  );
};

export default AppLayout;
