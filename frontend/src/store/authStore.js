import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import apiClient from '../api/axios';
import { connectSocket, disconnectSocket } from '../api/socket';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: true,

      setAuth: (user, accessToken) => {
        set({ user, accessToken, isAuthenticated: true });
        connectSocket(); // connect with new token
      },

      setToken: (accessToken) => set({ accessToken }),

      updateUser: (updates) => set((state) => ({ 
        user: state.user ? { ...state.user, ...updates } : null 
      })),

      logout: async () => {
        try {
          await apiClient.post('/auth/logout');
        } catch (e) { /* ignore */ }
        set({ user: null, accessToken: null, isAuthenticated: false });
        disconnectSocket();
        localStorage.removeItem('cityclove-auth');
      },

      // Initialize app state on mount
      initAuth: async () => {
        try {
          // Attempt silent refresh
          const data = await apiClient.post('/auth/refresh-token');
          if (data?.data?.accessToken) {
            // Also need to fetch profile or rely on token
            // For CityClove, we might want a /me route, but for now we assume 
            // the refresh-token endpoint doesn't return full user object, so we might need a /profile/me
            // Let's assume refresh returns accessToken and user is persisted
            set({ accessToken: data.data.accessToken, isAuthenticated: true, isInitializing: false });
            connectSocket();
            return true;
          }
        } catch (err) {
          // No valid session
          set({ user: null, accessToken: null, isAuthenticated: false, isInitializing: false });
          return false;
        }
        set({ isInitializing: false });
      },
    }),
    {
      name: 'cityclove-auth',
      partialize: (state) => ({ user: state.user }), // Only persist user info, not token
    }
  )
);

export default useAuthStore;
