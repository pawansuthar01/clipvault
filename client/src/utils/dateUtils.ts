/**
 * Date utility functions for formatting, parsing, and comparing dates
 */

export const dateUtils = {
  /**
   * Format a date to a readable string
   * @param date - Date object or timestamp
   * @param format - 'short' | 'long' | 'time' | 'full'
   */
  formatDate: (date: Date | number, format: 'short' | 'long' | 'time' | 'full' = 'short'): string => {
    const d = typeof date === 'number' ? new Date(date) : date;

    switch (format) {
      case 'short':
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      case 'long':
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      case 'time':
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      case 'full':
        return d.toLocaleString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      default:
        return d.toLocaleDateString();
    }
  },

  /**
   * Get relative time string (e.g., "2 hours ago", "yesterday")
   */
  getRelativeTime: (date: Date | number): string => {
    const d = typeof date === 'number' ? new Date(date) : date;
    const now = new Date();
    const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);

    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) return `${interval}y ago`;

    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return `${interval}mo ago`;

    interval = Math.floor(seconds / 86400);
    if (interval >= 1) {
      if (interval === 1) return 'yesterday';
      return `${interval}d ago`;
    }

    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return `${interval}h ago`;

    interval = Math.floor(seconds / 60);
    if (interval >= 1) return `${interval}m ago`;

    return 'just now';
  },

  /**
   * Get start of day for a given date
   */
  getStartOfDay: (date: Date | number): Date => {
    const d = typeof date === 'number' ? new Date(date) : new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  },

  /**
   * Get end of day for a given date
   */
  getEndOfDay: (date: Date | number): Date => {
    const d = typeof date === 'number' ? new Date(date) : new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  },

  /**
   * Check if date is today
   */
  isToday: (date: Date | number): boolean => {
    const d = typeof date === 'number' ? new Date(date) : date;
    const today = new Date();
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  },

  /**
   * Check if date is yesterday
   */
  isYesterday: (date: Date | number): boolean => {
    const d = typeof date === 'number' ? new Date(date) : date;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return (
      d.getFullYear() === yesterday.getFullYear() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getDate() === yesterday.getDate()
    );
  },

  /**
   * Get days difference between two dates
   */
  getDaysDifference: (date1: Date | number, date2: Date | number): number => {
    const d1 = typeof date1 === 'number' ? new Date(date1) : new Date(date1);
    const d2 = typeof date2 === 'number' ? new Date(date2) : new Date(date2);
    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  },

  /**
   * Add days to a date
   */
  addDays: (date: Date | number, days: number): Date => {
    const d = typeof date === 'number' ? new Date(date) : new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  },

  /**
   * Add hours to a date
   */
  addHours: (date: Date | number, hours: number): Date => {
    const d = typeof date === 'number' ? new Date(date) : new Date(date);
    d.setHours(d.getHours() + hours);
    return d;
  },

  /**
   * Add minutes to a date
   */
  addMinutes: (date: Date | number, minutes: number): Date => {
    const d = typeof date === 'number' ? new Date(date) : new Date(date);
    d.setMinutes(d.getMinutes() + minutes);
    return d;
  },

  /**
   * Parse duration string to seconds (e.g., "1:30:45" → 5445)
   */
  parseDurationToSeconds: (duration: string): number => {
    const parts = duration.split(':').reverse();
    let seconds = 0;

    parts.forEach((part, index) => {
      const num = parseInt(part, 10);
      if (index === 0) seconds += num; // seconds
      if (index === 1) seconds += num * 60; // minutes
      if (index === 2) seconds += num * 3600; // hours
    });

    return seconds;
  },

  /**
   * Format seconds to duration string (e.g., 5445 → "1:30:45")
   */
  formatDurationFromSeconds: (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  },
};
