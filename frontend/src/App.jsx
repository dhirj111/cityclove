import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import Onboarding from './pages/Onboarding';
import Feed from './pages/Feed';
import CityHall from './pages/CityHall';
import Rooms from './pages/Rooms';
import RoomDetail from './pages/RoomDetail';
import Profile from './pages/Profile';
import PostDetail from './pages/PostDetail';
import Search from './pages/Search';
import Notifications from './pages/Notifications';
import PublisherPortal from './pages/PublisherPortal';
import ShopPage from './pages/ShopPage';
import Messages from './pages/Messages';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Onboarding />} />
          <Route path="/idea" element={<Onboarding />} />
          <Route path="/plans" element={<Onboarding />} />
          <Route path="/trust" element={<Onboarding />} />
          <Route path="/investors" element={<Onboarding />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/city-hall" element={<CityHall />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/rooms/:roomId" element={<RoomDetail />} />
          <Route path="/profile/:username" element={<Profile />} />
          <Route path="/post/:postId" element={<PostDetail />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/publisher" element={<PublisherPortal />} />
          <Route path="/shop/:slug" element={<ShopPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
