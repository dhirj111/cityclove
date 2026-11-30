import { create } from 'zustand';
import { CITIES } from '../utils/constants';

const useUIStore = create((set, get) => ({
  activeCity: localStorage.getItem('cityclove-city') || null,
  isSidebarOpen: false,
  isComposeModalOpen: false,
  composeInitialRoom: null,
  activeFeedTab: 'latest',

  setCity: (city) => {
    if (CITIES.includes(city)) {
      localStorage.setItem('cityclove-city', city);
      set({ activeCity: city });
    }
  },

  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  closeSidebar: () => set({ isSidebarOpen: false }),

  openComposeModal: (room = null) => set({ isComposeModalOpen: true, composeInitialRoom: room }),
  closeComposeModal: () => set({ isComposeModalOpen: false, composeInitialRoom: null }),

  setFeedTab: (tab) => set({ activeFeedTab: tab }),
}));

export default useUIStore;
