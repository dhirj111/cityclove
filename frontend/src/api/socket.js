import { io } from 'socket.io-client';
import useAuthStore from '../store/authStore';

let socket = null;

export const connectSocket = () => {
  if (socket?.connected) return socket;

  const token = useAuthStore.getState().accessToken;
  const socketUrl = import.meta.env.VITE_WS_URL || '/';
  
  socket = io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connect error:', err.message);
  });

  return socket;
};

export const getSocket = () => {
  if (!socket) return connectSocket();
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
