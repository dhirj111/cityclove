// ============================================================
// CityClove — Express Application
// ============================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { generalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust reverse proxy (Voroa / Nginx / Cloudflare) for accurate client IP & rate limiting
app.set('trust proxy', 1);

// ── Security ──────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'blob:', 'https://accounts.google.com'],
      workerSrc: ["'self'", 'blob:'],
      childSrc: ["'self'", 'blob:', 'https://accounts.google.com'],
      frameSrc: ["'self'", 'https://accounts.google.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://tiles.openfreemap.org'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
      connectSrc: ["'self'", 'ws:', 'wss:', 'https:', 'http:'],
      mediaSrc: ["'self'", 'blob:', 'https:'],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: null,
    },
  },
}));

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5000',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5000',
  'https://cityclove.com',
  'https://www.cityclove.com',
  process.env.FRONTEND_URL,
  process.env.CORS_ORIGIN,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      origin.endsWith('.cityclove.com') ||
      origin.includes('voroa') ||
      process.env.NODE_ENV !== 'production'
    ) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body Parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ── Rate Limiting ─────────────────────────────────────────────
app.use('/api', generalLimiter);

// ── Health Check ──────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'CityClove API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ────────────────────────────────────────────────
// Routes are registered here after being imported.
// This function is called from server.js after DB is connected.
const registerRoutes = () => {
  const authRoutes = require('./routes/authRoutes');
  const userRoutes = require('./routes/userRoutes');
  const postRoutes = require('./routes/postRoutes');
  const commentRoutes = require('./routes/commentRoutes');
  const roomRoutes = require('./routes/roomRoutes');
  const messageRoutes = require('./routes/messageRoutes');
  const notificationRoutes = require('./routes/notificationRoutes');
  const searchRoutes = require('./routes/searchRoutes');
  const publisherRoutes = require('./routes/publisherRoutes');
  const adminRoutes = require('./routes/adminRoutes');
  const mapRoutes = require('./routes/mapRoutes');
  const shopRoutes = require('./routes/shopRoutes');

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/publisher', publisherRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/map', mapRoutes);
  app.use('/api/shops', shopRoutes);
};

// ── 404 Handler ───────────────────────────────────────────────
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
    code: 'ROUTE_NOT_FOUND',
  });
};

// ── Error Handler (must be last) ──────────────────────────────
app.use(errorHandler);

module.exports = { app, registerRoutes, notFoundHandler };
