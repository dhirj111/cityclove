// ============================================================
// CityClove — Application Constants
// ============================================================

const CITIES = ['Indore', 'Bhopal', 'Ujjain', 'Dewas'];

const CITY_DEMONYMS = {
  Indore: 'Indorean',
  Bhopal: 'Bhopalite',
  Ujjain: 'Ujjaini',
  Dewas: 'Dewasian',
};

const ANONYMOUS_NAMES = {
  Indore: 'Anonymous Indorean',
  Bhopal: 'Anonymous Bhopalite',
  Ujjain: 'Anonymous Ujjaini',
  Dewas: 'Anonymous Dewasian',
};

const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  PUBLISHER: 'publisher',
};

const POST_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  POLL: 'poll',
  DISCUSSION: 'discussion',
};

const NOTIFICATION_TYPES = {
  LIKE: 'like',
  COMMENT: 'comment',
  FOLLOW: 'follow',
  MENTION: 'mention',
  ROOM_ACTIVITY: 'room_activity',
  BREAKING_NEWS: 'breaking_news',
};

const REPORT_STATUS = {
  PENDING: 'pending',
  DISMISSED: 'dismissed',
  RESOLVED: 'resolved',
};

const ROOMS = [
  { name: 'News', slug: 'news', icon: '📰', description: 'Local news, updates and civic information' },
  { name: 'Memes', slug: 'memes', icon: '😂', description: 'Funny content and local humor' },
  { name: 'Students', slug: 'students', icon: '🎓', description: 'For students — exams, colleges, campus life' },
  { name: 'Food', slug: 'food', icon: '🍴', description: 'Restaurants, recipes, street food and reviews' },
  { name: 'Events', slug: 'events', icon: '🎉', description: 'Local events, meetups and festivals' },
  { name: 'Startups', slug: 'startups', icon: '🚀', description: 'Entrepreneurship, tech and local business' },
  { name: 'Jobs', slug: 'jobs', icon: '💼', description: 'Job postings, career advice and opportunities' },
  { name: 'Politics', slug: 'politics', icon: '🏛️', description: 'Local governance, elections and civic affairs' },
  { name: 'Social', slug: 'social', icon: '🤝', description: 'Community, meetups and social causes' },
];

const FEED_TABS = {
  LATEST: 'latest',
  TRENDING: 'trending',
  HOT: 'hot',
};

const PAGINATION = {
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 50,
  COMMENT_LIMIT: 20,
  MESSAGE_LIMIT: 50,
  NOTIFICATION_LIMIT: 20,
};

const TRENDING_SCORE_THRESHOLD = 10;

const OTP_EXPIRY_MINUTES = 10;

const BADGES = {
  EARLY_ADOPTER: 'Early Adopter',
  VERIFIED: 'Verified',
  POWER_USER: 'Power User',
  PUBLISHER: 'Publisher',
};

const SOCKET_NAMESPACES = {
  CHAT: '/chat',
  NOTIFICATIONS: '/notifications',
  PULSE: '/pulse',
};

const SOCKET_EVENTS = {
  // Chat
  CHAT_JOIN: 'chat:join',
  CHAT_LEAVE: 'chat:leave',
  CHAT_MESSAGE: 'chat:message',
  CHAT_TYPING: 'chat:typing',
  CHAT_STOP_TYPING: 'chat:stopTyping',
  CHAT_ACTIVE_USERS: 'chat:activeUsers',
  CHAT_HISTORY: 'chat:history',
  // Notifications
  NOTIFICATION_NEW: 'notification:new',
  NOTIFICATION_COUNT: 'notification:count',
  // Pulse
  PULSE_UPDATE: 'pulse:update',
  // Feed
  FEED_NEW_POSTS: 'feed:newPosts',
};

const DEMO_USER = {
  mobile: '9876543210',
  otp: '123456',
  username: 'pulse_indore',
  city: 'Indore',
};

const DEMO_USERS = [
  {
    mobile: '9876543210',
    otp: '123456',
    username: 'pulse_indore',
    displayName: 'CityClove Pulse',
    city: 'Indore',
  },
  {
    mobile: '9111122222',
    otp: '123456',
    username: 'dhanush',
    displayName: 'Dhanush',
    city: 'Indore',
  },
];

module.exports = {
  CITIES,
  CITY_DEMONYMS,
  ANONYMOUS_NAMES,
  USER_ROLES,
  POST_TYPES,
  NOTIFICATION_TYPES,
  REPORT_STATUS,
  ROOMS,
  FEED_TABS,
  PAGINATION,
  TRENDING_SCORE_THRESHOLD,
  OTP_EXPIRY_MINUTES,
  BADGES,
  SOCKET_NAMESPACES,
  SOCKET_EVENTS,
  DEMO_USER,
  DEMO_USERS,
};
