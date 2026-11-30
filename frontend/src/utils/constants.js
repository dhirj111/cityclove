// ============================================================
// CityClove Frontend — Global Constants
// ============================================================

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const CITIES = ['Indore', 'Bhopal', 'Ujjain', 'Dewas'];

export const CITY_DEMONYMS = {
  Indore: 'Indorean',
  Bhopal: 'Bhopalite',
  Ujjain: 'Ujjaini',
  Dewas: 'Dewasian',
};

export const ANONYMOUS_NAMES = {
  Indore: 'Anonymous Indorean',
  Bhopal: 'Anonymous Bhopalite',
  Ujjain: 'Anonymous Ujjaini',
  Dewas: 'Anonymous Dewasian',
};

export const CITY_COLORS = {
  Indore: '#4F6EF7',
  Bhopal: '#8B5CF6',
  Ujjain: '#F59E0B',
  Dewas: '#22C55E',
};

export const CITY_GRADIENTS = {
  Indore: 'from-accent-blue to-accent-purple',
  Bhopal: 'from-violet-500 to-blue-500',
  Ujjain: 'from-yellow-400 to-orange-500',
  Dewas: 'from-emerald-400 to-teal-500',
};

export const CITY_EMOJI = {
  Indore: 'location_city',
  Bhopal: 'account_balance',
  Ujjain: 'temple_hindu',
  Dewas: 'factory',
};

export const CITY_TAGLINES = {
  Indore: 'Heart of MP · Cleanest City',
  Bhopal: 'City of Lakes · Capital',
  Ujjain: 'Sacred City · Mahakal',
  Dewas: 'Industrial Heart · Rising',
};

export const ROOMS = [
  { name: 'News', slug: 'news', icon: 'newspaper' },
  { name: 'Memes', slug: 'memes', icon: 'mood' },
  { name: 'Students', slug: 'students', icon: 'school' },
  { name: 'Food', slug: 'food', icon: 'restaurant' },
  { name: 'Events', slug: 'events', icon: 'event' },
  { name: 'Startups', slug: 'startups', icon: 'rocket_launch' },
  { name: 'Jobs', slug: 'jobs', icon: 'work' },
  { name: 'Politics', slug: 'politics', icon: 'account_balance' },
  { name: 'Social', slug: 'social', icon: 'diversity_3' },
];

export const FEED_TABS = {
  LATEST: 'latest',
  TRENDING: 'trending',
  HOT: 'hot',
};

export const POST_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  POLL: 'poll',
  DISCUSSION: 'discussion',
};

export const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  PUBLISHER: 'publisher',
};

export const NOTIFICATION_TYPES = {
  LIKE: 'like',
  COMMENT: 'comment',
  FOLLOW: 'follow',
  MENTION: 'mention',
  ROOM_ACTIVITY: 'room_activity',
  BREAKING_NEWS: 'breaking_news',
};

export const NOTIFICATION_LABELS = {
  like: 'liked your post',
  comment: 'commented on your post',
  follow: 'started following you',
  mention: 'mentioned you',
  room_activity: 'Trending in room',
  breaking_news: 'Breaking news',
};

export const EMOJI_LIST = ['😂', '❤️', '🔥', '👍', '😮', '😢', '💯', '🙌', '🎉', '🙏', '😍', '👀', '💪', '✅', '🤔'];

export const SOCKET_EVENTS = {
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

export const BADGES = {
  EARLY_ADOPTER: 'Early Adopter',
  VERIFIED: 'Verified',
  POWER_USER: 'Power User',
  PUBLISHER: 'Publisher',
};

export const DEFAULT_AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city1',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city2',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city3',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city4',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city5',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=city6',
];

export const TRENDING_TOPICS = {
  Indore: ['#IndoreRains', '#SwachhIndore', '#IndoreFood', '#IndoreTraffic', '#IndoreStartups'],
  Bhopal: ['#BhopalLake', '#SmartBhopal', '#BhopalFood', '#BhopalTraffic', '#BhopalFest'],
  Ujjain: ['#Mahakaleshwar', '#Simhastha2028', '#UjjainTemple', '#UjjainFest', '#UjjainMemes'],
  Dewas: ['#DewasIndustry', '#DewasMela', '#MataTekri', '#DewasStartup', '#DewasFood'],
};

export const SHOP_CATEGORIES = [
  { id: 'milk_supply', label: 'Milk Supply', icon: 'local_drink', color: '#0ea5e9' },
  { id: 'goods_by_farmer', label: 'Goods by Farmer', icon: 'agriculture', color: '#eab308' },
  { id: 'vegetable_farms', label: 'Vegetable Farms', icon: 'eco', color: '#22c55e' },
  { id: 'msme_industries', label: 'MSME Industries', icon: 'factory', color: '#8b5cf6' },
  { id: 'shop', label: 'Shop', icon: 'storefront', color: '#f97316' },
];

export const SHOP_CATEGORY_MAP = Object.fromEntries(
  SHOP_CATEGORIES.map((c) => [c.id, c])
);

export const ROUTES = {
  ONBOARDING: '/',
  FEED: '/feed',
  POST: '/post/:id',
  ROOMS: '/rooms',
  ROOM: '/rooms/:id',
  CITY_HALL: '/city-hall',
  MESSAGES: '/messages',
  PROFILE: '/profile/:username',
  SEARCH: '/search',
  NOTIFICATIONS: '/notifications',
  PUBLISHER: '/publisher',
  ADMIN: '/admin',
  SHOP: '/shop/:slug',
};
