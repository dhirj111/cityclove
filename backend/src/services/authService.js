// ============================================================
// CityClove — Auth Service
// ============================================================

const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const { generateOTP } = require('../utils/generateOTP');
const { sendOtpEmail } = require('../utils/emailService');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwtHelper');
const { OTP_EXPIRY_MINUTES, DEMO_USER, DEMO_USERS } = require('../config/constants');
const userRepository = require('../repositories/userRepository');
const { isUsingMock, getMockStore } = require('../config/db');

const SALT_ROUNDS = 10;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '823465359732-u0domkobefcjcjo5k78tu79n1r18e5u9.apps.googleusercontent.com';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const buildUniqueUsername = async (preferred, fallbackPrefix = 'citizen') => {
  let base = (preferred || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 22);
  if (base.length < 3) base = `${fallbackPrefix}_${Date.now().toString().slice(-6)}`;

  if (isUsingMock()) {
    const store = getMockStore();
    if (!store.users.some((u) => u.username === base)) return base;
    return `${base}_${Date.now().toString().slice(-4)}`;
  }

  const User = require('../models/User');
  const exists = await User.findOne({ username: base }).lean();
  if (!exists) return base;
  return `${base}_${Date.now().toString().slice(-4)}`;
};

// ── Request OTP ────────────────────────────────────────────────

const requestOTP = async (mobile) => {
  // Demo user shortcut (pulse_indore, dhanush, etc.)
  const demoList = DEMO_USERS || [DEMO_USER];
  const demoUserMatch = demoList.find((d) => d.mobile === mobile);
  if (demoUserMatch) {
    const otp = demoUserMatch.otp;
    console.log(`\n📱 [CITYCLOVE OTP] ${mobile} → ${otp} (${demoUserMatch.username})\n`);
    const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);
    const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // Update demo user's OTP in store or MongoDB
    if (isUsingMock()) {
      const store = getMockStore();
      const demoUser = store.users.find(u => u.username === demoUserMatch.username);
      if (demoUser) {
        demoUser.otpHash = otpHash;
        demoUser.otpExpiry = otpExpiry;
      }
    } else {
      const User = require('../models/User');
      await User.updateOne({ username: demoUserMatch.username }, { otpHash, otpExpiry });
    }
    return { otp, isNewUser: false };
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);
  const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  console.log(`\n📱 [CITYCLOVE OTP] ${mobile} → ${otp}\n`);

  let existingUser = null;
  if (isUsingMock()) {
    const store = getMockStore();
    for (const user of store.users) {
      try {
        const match = await bcrypt.compare(mobile, user.mobile);
        if (match) { existingUser = user; break; }
      } catch { /* continue */ }
    }
    if (existingUser) {
      existingUser.otpHash = otpHash;
      existingUser.otpExpiry = otpExpiry;
    } else {
      // Store OTP temporarily for new user registration
      store.otpStore.set(mobile, { otpHash, otpExpiry });
    }
  } else {
    const User = require('../models/User');
    existingUser = await User.findOne({ mobile }).lean();
    if (!existingUser) {
      const allUsers = await User.find({}, 'mobile').lean();
      for (const u of allUsers) {
        if (u.mobile) {
          try {
            if (await bcrypt.compare(mobile, u.mobile)) {
              existingUser = u;
              break;
            }
          } catch { /* continue */ }
        }
      }
    }

    if (existingUser) {
      await User.updateOne({ _id: existingUser._id }, { otpHash, otpExpiry });
    } else {
      if (!global._otpStore) global._otpStore = new Map();
      global._otpStore.set(mobile, { otpHash, otpExpiry });
    }
  }

  const isNewUser = !existingUser;
  return { otp, isNewUser };
};

// ── Verify OTP ─────────────────────────────────────────────────

const verifyOTP = async (mobile, otp, city, profileMeta = {}) => {
  // Demo users shortcut (pulse_indore, dhanush, etc.)
  const demoList = DEMO_USERS || [DEMO_USER];
  const demoUserMatch = demoList.find((d) => d.mobile === mobile && d.otp === otp);
  if (demoUserMatch) {
    let user = null;
    if (isUsingMock()) {
      const store = getMockStore();
      user = store.users.find(u => u.username === demoUserMatch.username);
    } else {
      const User = require('../models/User');
      user = await User.findOne({ username: demoUserMatch.username }).lean();
    }
    if (!user) throw new Error(`Demo user "${demoUserMatch.username}" not found in database`);
    const { accessToken, refreshToken } = generateTokenPair(user);
    // Store refresh token
    if (isUsingMock()) {
      user.refreshToken = refreshToken;
    } else {
      const User = require('../models/User');
      await User.updateOne({ _id: user._id }, { refreshToken });
    }
    const isNewUser = false;
    return { accessToken, refreshToken, user: sanitizeUser(user), isNewUser };
  }

  if (isUsingMock()) {
    const store = getMockStore();

    // Find existing user
    let existingUser = null;
    for (const user of store.users) {
      try {
        const match = await bcrypt.compare(mobile, user.mobile);
        if (match) { existingUser = user; break; }
      } catch { /* continue */ }
    }

    if (existingUser) {
      // Verify OTP
      if (!existingUser.otpHash || !existingUser.otpExpiry) {
        throw new Error('OTP not requested or expired');
      }
      if (new Date() > existingUser.otpExpiry) {
        throw new Error('OTP has expired');
      }
      const valid = await bcrypt.compare(otp, existingUser.otpHash);
      if (!valid) throw new Error('Invalid OTP');

      // Clear OTP
      existingUser.otpHash = null;
      existingUser.otpExpiry = null;

      const { accessToken, refreshToken } = generateTokenPair(existingUser);
      existingUser.refreshToken = refreshToken;

      return { accessToken, refreshToken, user: sanitizeUser(existingUser), isNewUser: false };
    } else {
      // New user — verify from otpStore
      const otpData = store.otpStore.get(mobile);
      if (!otpData) throw new Error('OTP not requested');
      if (new Date() > otpData.otpExpiry) throw new Error('OTP has expired');
      const valid = await bcrypt.compare(otp, otpData.otpHash);
      if (!valid) throw new Error('Invalid OTP');

      store.otpStore.delete(mobile);

      // Create new user (city required for new users)
      if (!city) throw new Error('City is required for new users');
      const { v4: uuidv4 } = require('uuid');
      const mobileHash = await bcrypt.hash(mobile, SALT_ROUNDS);
      const cleanUsername = profileMeta.username
        ? profileMeta.username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24)
        : `citizen_${Date.now().toString().slice(-6)}`;
      const newUser = {
        _id: uuidv4(),
        mobile: mobileHash,
        username: cleanUsername || `citizen_${Date.now().toString().slice(-6)}`,
        displayName: (profileMeta.displayName || '').trim() || 'Citizen',
        bio: '',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername || Date.now()}`,
        city,
        role: 'user',
        isSeller: Boolean(profileMeta.isSeller),
        isAnonymous: false,
        joinedRooms: [],
        bookmarks: [],
        trustScore: 50,
        badges: ['Early Adopter'],
        otpHash: null,
        otpExpiry: null,
        isActive: true,
        publisherName: null,
        publisherLogo: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.users.push(newUser);

      const { accessToken, refreshToken } = generateTokenPair(newUser);
      newUser.refreshToken = refreshToken;

      return { accessToken, refreshToken, user: sanitizeUser(newUser), isNewUser: true };
    }
  }

  // Real MongoDB mode
  const User = require('../models/User');
  let existingUser = await User.findOne({ mobile }).lean();
  if (!existingUser) {
    const allUsers = await User.find({}).lean();
    for (const u of allUsers) {
      if (u.mobile) {
        try {
          if (await bcrypt.compare(mobile, u.mobile)) {
            existingUser = u;
            break;
          }
        } catch { /* continue */ }
      }
    }
  }

  if (existingUser) {
    if (!existingUser.otpHash || !existingUser.otpExpiry) {
      throw new Error('OTP not requested or expired');
    }
    if (new Date() > new Date(existingUser.otpExpiry)) {
      throw new Error('OTP has expired');
    }
    const valid = await bcrypt.compare(otp, existingUser.otpHash);
    if (!valid) throw new Error('Invalid OTP');

    const { accessToken, refreshToken } = generateTokenPair(existingUser);
    await User.updateOne({ _id: existingUser._id }, { otpHash: null, otpExpiry: null, refreshToken });

    return { accessToken, refreshToken, user: sanitizeUser(existingUser), isNewUser: false };
  } else {
    if (!global._otpStore || !global._otpStore.has(mobile)) {
      throw new Error('OTP not requested');
    }
    const otpData = global._otpStore.get(mobile);
    if (new Date() > new Date(otpData.otpExpiry)) throw new Error('OTP has expired');
    const valid = await bcrypt.compare(otp, otpData.otpHash);
    if (!valid) throw new Error('Invalid OTP');

    global._otpStore.delete(mobile);

    if (!city) throw new Error('City is required for new users');
    const mobileHash = await bcrypt.hash(mobile, SALT_ROUNDS);
    let cleanUsername = profileMeta.username
      ? profileMeta.username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24)
      : `citizen_${Date.now().toString().slice(-6)}`;
    if (!cleanUsername) cleanUsername = `citizen_${Date.now().toString().slice(-6)}`;
    const existingUsername = await User.findOne({ username: cleanUsername }).lean();
    if (existingUsername) cleanUsername = `${cleanUsername}_${Date.now().toString().slice(-4)}`;
    const newUser = await User.create({
      mobile: mobileHash,
      username: cleanUsername,
      displayName: (profileMeta.displayName || '').trim() || cleanUsername,
      bio: '',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername}`,
      city,
      role: 'user',
      isSeller: Boolean(profileMeta.isSeller),
      isAnonymous: false,
      joinedRooms: [],
      bookmarks: [],
      trustScore: 50,
      badges: ['Early Adopter'],
      isActive: true,
    });

    const { accessToken, refreshToken } = generateTokenPair(newUser);
    await User.updateOne({ _id: newUser._id }, { refreshToken });

    return { accessToken, refreshToken, user: sanitizeUser(newUser.toObject ? newUser.toObject() : newUser), isNewUser: true };
  }
};

// ── Refresh Token ──────────────────────────────────────────────

const refreshTokens = async (refreshToken) => {
  if (!refreshToken) throw new Error('Refresh token required');
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) throw new Error('Invalid refresh token');

  const user = await userRepository.findById(decoded.id);
  if (!user) throw new Error('User not found');
  if (!user.isActive) throw new Error('Account is disabled');
  if (user.refreshToken !== refreshToken) throw new Error('Refresh token mismatch');

  const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(user);

  if (isUsingMock()) {
    const store = getMockStore();
    const u = store.users.find(u => u._id === user._id);
    if (u) u.refreshToken = newRefreshToken;
  } else {
    await userRepository.updateRefreshToken(user._id, newRefreshToken);
  }

  return { accessToken, refreshToken: newRefreshToken };
};

// ── Logout ─────────────────────────────────────────────────────

const logout = async (userId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (user) user.refreshToken = null;
  } else {
    await userRepository.updateRefreshToken(userId, null);
  }
};

// ── Update Profile (new user setup) ───────────────────────────

const updateProfile = async (userId, { username, displayName, avatar, isAnonymous, bio, city }) => {
  const updates = {};
  if (username) {
    // Check username uniqueness
    const existing = await userRepository.findByUsername(username);
    if (existing && String(existing._id) !== String(userId)) throw new Error('Username already taken');
    updates.username = username.toLowerCase();
  }
  if (displayName !== undefined) updates.displayName = displayName;
  if (avatar !== undefined) updates.avatar = avatar;
  if (isAnonymous !== undefined) updates.isAnonymous = isAnonymous;
  if (bio !== undefined) updates.bio = bio;
  if (city !== undefined) updates.city = city;
  updates.updatedAt = new Date();

  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (!user) throw new Error('User not found');
    Object.assign(user, updates);
    return sanitizeUser(user);
  }
  const updated = await userRepository.update(userId, updates);
  return sanitizeUser(updated);
};

// ── Email OTP (Resend) ─────────────────────────────────────────

const requestEmailOTP = async (email, purpose = 'auth') => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Valid email address is required');
  }

  let existingUser = null;
  if (isUsingMock()) {
    const store = getMockStore();
    existingUser = store.users.find((u) => u.email === cleanEmail) || null;
  } else {
    const User = require('../models/User');
    existingUser = await User.findOne({ email: cleanEmail }).lean();
  }

  // If user is trying to log in with an unregistered email, redirect to Sign Up without sending OTP yet
  if (purpose === 'login' && !existingUser) {
    return { isNewUser: true, needsSignup: true };
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);
  const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  if (isUsingMock()) {
    const store = getMockStore();
    if (existingUser) {
      existingUser.otpHash = otpHash;
      existingUser.otpExpiry = otpExpiry;
    } else {
      if (!store.emailOtpStore) store.emailOtpStore = new Map();
      store.emailOtpStore.set(cleanEmail, { otpHash, otpExpiry });
    }
  } else {
    const User = require('../models/User');
    if (existingUser) {
      await User.updateOne({ _id: existingUser._id }, { otpHash, otpExpiry });
    } else {
      if (!global._emailOtpStore) global._emailOtpStore = new Map();
      global._emailOtpStore.set(cleanEmail, { otpHash, otpExpiry });
    }
  }

  await sendOtpEmail(cleanEmail, otp, purpose);
  console.log(`📧 [CITYCLOVE EMAIL OTP] ${cleanEmail} sent`);

  return { isNewUser: !existingUser, needsSignup: false };
};

const verifyEmailOTP = async (email, otp, city, profileMeta = {}) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !otp) throw new Error('Email and verification code are required');

  if (isUsingMock()) {
    const store = getMockStore();
    const existingUser = store.users.find((u) => u.email === cleanEmail) || null;

    if (existingUser) {
      if (!existingUser.otpHash || !existingUser.otpExpiry) throw new Error('OTP not requested or expired');
      if (new Date() > existingUser.otpExpiry) throw new Error('Verification code has expired');
      const valid = await bcrypt.compare(otp, existingUser.otpHash);
      if (!valid) throw new Error('Invalid verification code');

      existingUser.otpHash = null;
      existingUser.otpExpiry = null;
      existingUser.emailVerified = true;
      const { accessToken, refreshToken } = generateTokenPair(existingUser);
      existingUser.refreshToken = refreshToken;
      return { accessToken, refreshToken, user: sanitizeUser(existingUser), isNewUser: false };
    }

    const otpData = store.emailOtpStore?.get(cleanEmail);
    if (!otpData) throw new Error('Please request a verification code first');
    if (new Date() > otpData.otpExpiry) throw new Error('Verification code has expired');
    const valid = await bcrypt.compare(otp, otpData.otpHash);
    if (!valid) throw new Error('Invalid verification code');
    store.emailOtpStore.delete(cleanEmail);

    if (!city) throw new Error('City is required for new users');
    const { v4: uuidv4 } = require('uuid');
    const username = await buildUniqueUsername(profileMeta.username || cleanEmail.split('@')[0]);
    const newUser = {
      _id: uuidv4(),
      email: cleanEmail,
      emailVerified: true,
      username,
      displayName: (profileMeta.displayName || '').trim() || username,
      bio: '',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      city,
      role: 'user',
      isSeller: Boolean(profileMeta.isSeller),
      isAnonymous: false,
      joinedRooms: [],
      bookmarks: [],
      trustScore: 50,
      badges: ['Early Adopter'],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.users.push(newUser);
    const { accessToken, refreshToken } = generateTokenPair(newUser);
    newUser.refreshToken = refreshToken;
    return { accessToken, refreshToken, user: sanitizeUser(newUser), isNewUser: true };
  }

  // Real MongoDB mode
  const User = require('../models/User');
  const existingUser = await User.findOne({ email: cleanEmail }).lean();

  if (existingUser) {
    if (!existingUser.otpHash || !existingUser.otpExpiry) throw new Error('OTP not requested or expired');
    if (new Date() > new Date(existingUser.otpExpiry)) throw new Error('Verification code has expired');
    const valid = await bcrypt.compare(otp, existingUser.otpHash);
    if (!valid) throw new Error('Invalid verification code');

    const { accessToken, refreshToken } = generateTokenPair(existingUser);
    await User.updateOne(
      { _id: existingUser._id },
      { otpHash: null, otpExpiry: null, emailVerified: true, refreshToken }
    );
    return { accessToken, refreshToken, user: sanitizeUser(existingUser), isNewUser: false };
  }

  if (!global._emailOtpStore || !global._emailOtpStore.has(cleanEmail)) {
    throw new Error('Please request a verification code first');
  }
  const otpData = global._emailOtpStore.get(cleanEmail);
  if (new Date() > new Date(otpData.otpExpiry)) throw new Error('Verification code has expired');
  const valid = await bcrypt.compare(otp, otpData.otpHash);
  if (!valid) throw new Error('Invalid verification code');
  global._emailOtpStore.delete(cleanEmail);

  if (!city) throw new Error('City is required for new users');
  const username = await buildUniqueUsername(profileMeta.username || cleanEmail.split('@')[0]);
  const newUser = await User.create({
    email: cleanEmail,
    emailVerified: true,
    username,
    displayName: (profileMeta.displayName || '').trim() || username,
    bio: '',
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    city,
    role: 'user',
    isSeller: Boolean(profileMeta.isSeller),
    isAnonymous: false,
    joinedRooms: [],
    bookmarks: [],
    trustScore: 50,
    badges: ['Early Adopter'],
    isActive: true,
  });

  const { accessToken, refreshToken } = generateTokenPair(newUser);
  await User.updateOne({ _id: newUser._id }, { refreshToken });
  return { accessToken, refreshToken, user: sanitizeUser(newUser), isNewUser: true };
};

// ── Google One Tap / OAuth ID Token Auth ───────────────────────

const googleAuth = async (credential, city = 'Indore', profileMeta = {}) => {
  if (!credential) throw new Error('Google credential token is required');

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new Error('Invalid Google account payload');
  }

  const googleId = payload.sub;
  const cleanEmail = payload.email.toLowerCase().trim();
  const googleName = (profileMeta.displayName || '').trim() || payload.name || cleanEmail.split('@')[0];
  const googlePicture = payload.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanEmail}`;
  const mode = profileMeta.mode || 'login';

  if (isUsingMock()) {
    const store = getMockStore();
    let user = store.users.find((u) => u.googleId === googleId || u.email === cleanEmail) || null;
    let isNewUser = false;

    if (!user && mode === 'login') {
      return {
        needsSignup: true,
        isNewUser: true,
        googleProfile: {
          email: cleanEmail,
          displayName: payload.name || cleanEmail.split('@')[0],
          avatar: googlePicture,
        },
      };
    }

    if (!user) {
      isNewUser = true;
      const { v4: uuidv4 } = require('uuid');
      const username = await buildUniqueUsername(profileMeta.username || cleanEmail.split('@')[0]);
      user = {
        _id: uuidv4(),
        googleId,
        email: cleanEmail,
        emailVerified: true,
        username,
        displayName: googleName,
        bio: '',
        avatar: googlePicture,
        city,
        role: 'user',
        isSeller: Boolean(profileMeta.isSeller),
        isAnonymous: false,
        joinedRooms: [],
        bookmarks: [],
        trustScore: 50,
        badges: ['Early Adopter'],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.users.push(user);
    } else {
      user.googleId = googleId;
      user.emailVerified = true;
      if (!user.avatar) user.avatar = googlePicture;
    }

    const { accessToken, refreshToken } = generateTokenPair(user);
    user.refreshToken = refreshToken;
    return { accessToken, refreshToken, user: sanitizeUser(user), isNewUser, needsSignup: false };
  }

  // Real MongoDB mode
  const User = require('../models/User');
  let user = await User.findOne({ $or: [{ googleId }, { email: cleanEmail }] }).lean();
  let isNewUser = false;

  if (!user && mode === 'login') {
    return {
      needsSignup: true,
      isNewUser: true,
      googleProfile: {
        email: cleanEmail,
        displayName: payload.name || cleanEmail.split('@')[0],
        avatar: googlePicture,
      },
    };
  }

  if (!user) {
    isNewUser = true;
    const username = await buildUniqueUsername(profileMeta.username || cleanEmail.split('@')[0]);
    const created = await User.create({
      googleId,
      email: cleanEmail,
      emailVerified: true,
      username,
      displayName: googleName,
      bio: '',
      avatar: googlePicture,
      city,
      role: 'user',
      isSeller: Boolean(profileMeta.isSeller),
      isAnonymous: false,
      joinedRooms: [],
      bookmarks: [],
      trustScore: 50,
      badges: ['Early Adopter'],
      isActive: true,
    });
    user = created.toObject();
  } else {
    const updates = { googleId, emailVerified: true };
    if (!user.avatar && googlePicture) updates.avatar = googlePicture;
    await User.updateOne({ _id: user._id }, updates);
    user = { ...user, ...updates };
  }

  const { accessToken, refreshToken } = generateTokenPair(user);
  await User.updateOne({ _id: user._id }, { refreshToken });
  return { accessToken, refreshToken, user: sanitizeUser(user), isNewUser, needsSignup: false };
};

// ── Sanitize user (remove sensitive fields) ───────────────────

const sanitizeUser = (user) => {
  if (!user) return null;
  const raw = user.toObject ? user.toObject() : user;
  const { mobile, refreshToken, otpHash, otpExpiry, ...safe } = raw;
  return safe;
};

module.exports = {
  requestOTP,
  verifyOTP,
  requestEmailOTP,
  verifyEmailOTP,
  googleAuth,
  refreshTokens,
  logout,
  updateProfile,
  sanitizeUser,
};
