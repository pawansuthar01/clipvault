/**
 * SavedStore - Persistent bookmarking/liking system
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface SavedItem {
  id: string; // unique ID
  url: string;
  title: string;
  platform: 'youtube' | 'tiktok' | 'instagram' | 'twitter' | 'generic';
  contentType: 'Video' | 'Audio' | 'Shorts' | 'mixed';
  savedAt: number;
  thumbnail?: string;
  channel?: string;
  duration?: number;
  views?: string;
  description?: string;
  tags: string[]; // user-added tags for organization
  notes?: string; // user notes
}

interface SavedState {
  items: SavedItem[];
  addSavedItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  removeSavedItem: (id: string) => void;
  updateSavedItem: (id: string, updates: Partial<SavedItem>) => void;
  isSavedByUrl: (url: string) => boolean;
  getSavedItemByUrl: (url: string) => SavedItem | undefined;
  getSavedByPlatform: (platform: SavedItem['platform']) => SavedItem[];
  getSavedByContentType: (type: SavedItem['contentType']) => SavedItem[];
  searchSavedItems: (query: string) => SavedItem[];
  getSortedSaved: (sortBy: 'newest' | 'oldest' | 'title' | 'platform') => SavedItem[];
  clearAllSaved: () => void;
  getTotalSaved: () => number;
  getStats: () => { total: number; byPlatform: Record<string, number>; byType: Record<string, number> };
}

export const useSavedStore = create<SavedState>()(
  persist(
    (set, get) => ({
      items: [],

      addSavedItem: (item) =>
        set((state) => {
          // Check for duplicates
          if (state.items.find((i) => i.url === item.url)) {
            return state;
          }

          const newItem: SavedItem = {
            ...item,
            id: `saved-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            savedAt: Date.now(),
          };

          return {
            items: [newItem, ...state.items],
          };
        }),

      removeSavedItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),

      updateSavedItem: (id, updates) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...updates,
                  id: item.id, // prevent ID overwrite
                  savedAt: item.savedAt, // prevent timestamp change
                }
              : item
          ),
        })),

      isSavedByUrl: (url) => {
        return get().items.some((item) => item.url === url);
      },

      getSavedItemByUrl: (url) => {
        return get().items.find((item) => item.url === url);
      },

      getSavedByPlatform: (platform) => {
        return get().items.filter((item) => item.platform === platform);
      },

      getSavedByContentType: (type) => {
        return get().items.filter((item) => item.contentType === type);
      },

      searchSavedItems: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().items.filter(
          (item) =>
            item.title.toLowerCase().includes(lowerQuery) ||
            item.url.toLowerCase().includes(lowerQuery) ||
            item.channel?.toLowerCase().includes(lowerQuery) ||
            item.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
        );
      },

      getSortedSaved: (sortBy) => {
        const items = [...get().items];

        switch (sortBy) {
          case 'newest':
            return items.sort((a, b) => b.savedAt - a.savedAt);
          case 'oldest':
            return items.sort((a, b) => a.savedAt - b.savedAt);
          case 'title':
            return items.sort((a, b) => a.title.localeCompare(b.title));
          case 'platform':
            return items.sort((a, b) => a.platform.localeCompare(b.platform));
          default:
            return items;
        }
      },

      clearAllSaved: () =>
        set({
          items: [],
        }),

      getTotalSaved: () => {
        return get().items.length;
      },

      getStats: () => {
        const items = get().items;
        const byPlatform: Record<string, number> = {};
        const byType: Record<string, number> = {};

        items.forEach((item) => {
          byPlatform[item.platform] = (byPlatform[item.platform] || 0) + 1;
          byType[item.contentType] = (byType[item.contentType] || 0) + 1;
        });

        return {
          total: items.length,
          byPlatform,
          byType,
        };
      },
    }),
    {
      name: 'saved-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
