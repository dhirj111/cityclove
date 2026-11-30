// ============================================================
// CityClove — Server Entry Point
// ============================================================

require('dotenv').config();
const http = require('http');
const { app, registerRoutes, notFoundHandler } = require('./app');
const { connect } = require('./config/db');
const { initializeSockets } = require('./sockets');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect to database (or initialize mock store)
    await connect();

    // 2. Register all API routes
    registerRoutes();

    // 2.5 Serve Frontend build for single-service fullstack deployment (e.g. Voroa / cityclove.com)
    const path = require('path');
    const fs = require('fs');
    const express = require('express');
    const distPath = path.resolve(__dirname, '../../frontend/dist');
    if (fs.existsSync(distPath)) {
      console.log(`📦 Serving frontend from ${distPath}`);
      app.use(express.static(distPath));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/socket.io') || req.path === '/health') {
          return next();
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    // 3. Add 404 handler after routes (for unmatched API endpoints)
    app.use(notFoundHandler);

    // 4. Create HTTP server
    const server = http.createServer(app);

    // 5. Initialize Socket.IO
    initializeSockets(server);

    // 6. Start listening
    server.listen(PORT, () => {
      console.log('');
      console.log('🌊 ====================================');
      console.log(`🌊  CityClove Backend — v1.0.0`);
      console.log(`🌊  Running on http://localhost:${PORT}`);
      console.log(`🌊  Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌊  DB:   ${process.env.MONGODB_URI ? 'MongoDB' : 'In-memory mock'}`);
      console.log('🌊 ====================================');
      console.log('');
      console.log('🔐 Demo credentials:');
      console.log('   Mobile: 9876543210');
      console.log('   OTP:    123456');
      console.log('   User:   @pulse_indore (admin + publisher)');
      console.log('');
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`\n📴 Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Unhandled errors
    process.on('unhandledRejection', (reason) => {
      console.error('❌ Unhandled Promise Rejection:', reason);
    });

    process.on('uncaughtException', (err) => {
      console.error('❌ Uncaught Exception:', err);
      process.exit(1);
    });

  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
