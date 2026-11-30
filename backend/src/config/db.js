// ============================================================
// CityClove — Dual-Mode Database Configuration
// Switches between real MongoDB and in-memory mock store
// via MONGODB_URI env variable. Zero refactoring required.
// ============================================================

const mongoose = require('mongoose');

let isConnected = false;
let useMock = false;

// In-memory store (used when MONGODB_URI is absent)
let mockStore = null;

const connect = async () => {
  if (process.env.MONGODB_URI) {
    // ── Real MongoDB ──────────────────────────────────────────
    if (isConnected) return;
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
      });
      isConnected = true;
      useMock = false;
      console.log('✅ [DB] MongoDB connected successfully');
      const { seedMongoIfNeeded } = require('../utils/seedMongo');
      await seedMongoIfNeeded();
    } catch (err) {
      console.error('❌ [DB] MongoDB connection failed:', err.message);
      process.exit(1);
    }
  } else {
    // ── In-Memory Mock Store ──────────────────────────────────
    useMock = true;
    const { initializeMockStore } = require('../utils/seedData');
    mockStore = await initializeMockStore();
    console.log('✅ [DB] In-memory mock store initialized (demo mode)');
    console.log('   ℹ️  Set MONGODB_URI in .env to use real MongoDB');
  }
};

const getMockStore = () => {
  if (!useMock) throw new Error('getMockStore called but useMock is false');
  return mockStore;
};

const isUsingMock = () => useMock;

module.exports = { connect, getMockStore, isUsingMock };
