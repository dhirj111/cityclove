// ============================================================
// CityClove — Socket.IO Server
// ============================================================

const { Server } = require('socket.io');
const { verifyAccessToken } = require('./utils/jwtHelper');

let io;

const initializeSockets = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => callback(null, true),
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  // Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (token) {
      const decoded = verifyAccessToken(token);
      if (decoded) {
        socket.user = decoded;
        return next();
      }
    }
    // Allow anonymous connections for read-only access (City Hall)
    socket.user = null;
    next();
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (User: ${socket.user?.username || 'Guest'})`);

    // Join personal notification channel
    if (socket.user) {
      socket.join(`user:${socket.user.id}`);
    }

    // Join City Hall
    socket.on('chat:join', ({ city }) => {
      socket.join(`city:${city}`);
      console.log(`🔌 ${socket.id} joined city:${city}`);
    });

    socket.on('chat:leave', ({ city }) => {
      socket.leave(`city:${city}`);
    });

    // Handle typing indicators in City Hall
    socket.on('chat:typing', ({ city }) => {
      if (socket.user) {
        socket.to(`city:${city}`).emit('chat:typing', {
          userId: socket.user.id,
          username: socket.user.username,
        });
      }
    });

    socket.on('chat:stopTyping', ({ city }) => {
      if (socket.user) {
        socket.to(`city:${city}`).emit('chat:stopTyping', {
          userId: socket.user.id,
          username: socket.user.username,
        });
      }
    });

    // Join Room feed (live post updates)
    socket.on('room:join', ({ roomId }) => {
      socket.join(`room:${roomId}`);
    });

    socket.on('room:leave', ({ roomId }) => {
      socket.leave(`room:${roomId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

module.exports = { initializeSockets, getIO };
