/**
 * History utilities - Grouping and filtering downloads
 */

import { DownloadItem } from '@/stores/downloadsStore';

export type DownloadFilter = 'all' | 'completed' | 'downloading' | 'failed';
export type SortOption = 'recent' | 'oldest' | 'queued-first';

export interface GroupedDownloads {
  date: string; // "Today", "Yesterday", "March 15", etc
  timestamp: number;
  downloads: DownloadItem[];
}

/**
 * Format date for grouping
 */
export const formatGroupDate = (timestamp: number): { label: string; timestamp: number } => {
  const now = new Date();
  const date = new Date(timestamp);

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (dateOnly.getTime() === today.getTime()) {
    return { label: 'Today', timestamp };
  }

  if (dateOnly.getTime() === yesterday.getTime()) {
    return { label: 'Yesterday', timestamp };
  }

  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  if (dateOnly.getTime() > weekAgo.getTime()) {
    const weekday = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return { label: weekday, timestamp };
  }

  const monthYear = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return { label: monthYear, timestamp };
};

/**
 * Group downloads by date
 */
export const groupDownloadsByDate = (downloads: DownloadItem[]): GroupedDownloads[] => {
  const grouped: Map<string, DownloadItem[]> = new Map();

  // Group by date
  downloads.forEach((download) => {
    const { label, timestamp } = formatGroupDate(download.createdAt);
    if (!grouped.has(label)) {
      grouped.set(label, []);
    }
    grouped.get(label)?.push(download);
  });

  // Convert to array and sort
  const result: GroupedDownloads[] = Array.from(grouped.entries()).map(([label, items]) => ({
    date: label,
    timestamp: items[0]?.createdAt || 0,
    downloads: items,
  }));

  // Sort groups by most recent first
  result.sort((a, b) => b.timestamp - a.timestamp);

  return result;
};

/**
 * Filter downloads
 */
export const filterDownloads = (
  downloads: DownloadItem[],
  filter: DownloadFilter,
  searchQuery: string
): DownloadItem[] => {
  let filtered = downloads;

  // Apply status filter
  if (filter !== 'all') {
    if (filter === 'downloading') {
      filtered = filtered.filter((d) => ['queued', 'downloading', 'processing'].includes(d.status));
    } else if (filter === 'completed') {
      filtered = filtered.filter((d) => d.status === 'completed');
    } else if (filter === 'failed') {
      filtered = filtered.filter((d) => d.status === 'failed' || d.status === 'cancelled');
    }
  }

  // Apply search filter
  if (searchQuery.length > 0) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (d) =>
        d.title.toLowerCase().includes(query) ||
        d.mediaUrl.toLowerCase().includes(query) ||
        d.format.toLowerCase().includes(query)
    );
  }

  return filtered;
};

/**
 * Sort downloads
 */
export const sortDownloads = (downloads: DownloadItem[], sortBy: SortOption): DownloadItem[] => {
  const sorted = [...downloads];

  switch (sortBy) {
    case 'recent':
      sorted.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case 'oldest':
      sorted.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case 'queued-first':
      sorted.sort((a, b) => {
        const statusOrder = { downloading: 0, processing: 1, queued: 2, completed: 3, failed: 4, cancelled: 5 };
        const aOrder = statusOrder[a.status as keyof typeof statusOrder] ?? 99;
        const bOrder = statusOrder[b.status as keyof typeof statusOrder] ?? 99;
        if (aOrder !== bOrder) return aOrder - bOrder;
        return b.createdAt - a.createdAt;
      });
      break;
  }

  return sorted;
};

/**
 * Get status stats
 */
export const getDownloadStats = (downloads: DownloadItem[]) => {
  return {
    total: downloads.length,
    downloading: downloads.filter((d) => ['queued', 'downloading', 'processing'].includes(d.status)).length,
    completed: downloads.filter((d) => d.status === 'completed').length,
    failed: downloads.filter((d) => d.status === 'failed' || d.status === 'cancelled').length,
  };
};
