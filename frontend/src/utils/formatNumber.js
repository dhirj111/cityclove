// ============================================================
// CityClove — Number Formatting Utilities
// ============================================================

/**
 * Compact number format: 1247 → "1.2K", 1200000 → "1.2M"
 */
export const formatCount = (num) => {
  if (num === undefined || num === null) return '0';
  const n = typeof num === 'number' ? num : parseInt(num, 10);
  if (isNaN(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toString();
};

/**
 * Full number with Indian locale formatting: 1247 → "1,247"
 */
export const formatNumber = (num) => {
  if (num === undefined || num === null) return '0';
  const n = typeof num === 'number' ? num : parseInt(num, 10);
  if (isNaN(n)) return '0';
  return n.toLocaleString('en-IN');
};

/**
 * Percentage: 0.753 → "75%"
 */
export const formatPercent = (value, total) => {
  if (!total || total === 0) return '0%';
  return `${Math.round((value / total) * 100)}%`;
};

/**
 * Notification badge count: 10 → "9+"
 */
export const formatBadgeCount = (count, max = 9) => {
  if (!count) return null;
  if (count > max) return `${max}+`;
  return count.toString();
};

/**
 * File size: 1048576 → "1 MB"
 */
export const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};

export default {
  formatCount,
  formatNumber,
  formatPercent,
  formatBadgeCount,
  formatFileSize,
};
