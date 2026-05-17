import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

interface SettingsState {
  autoDownload: boolean;
  appMode: 'user' | 'admin';
  saveLocation: 'download' | 'custom';
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  maxConcurrentDownloads: 1 | 2 | 3;
  setAutoDownload: (enabled: boolean) => void;
  setAppMode: (mode: 'user' | 'admin') => void;
  setSaveLocation: (location: 'download' | 'custom') => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  setNotifications: (enabled: boolean) => void;
  setMaxConcurrentDownloads: (value: 1 | 2 | 3) => void;
  resetSettings: () => void;
}

const defaultSettings = {
  autoDownload: true,
  appMode: 'admin' as const,
  saveLocation: 'download' as const,
  theme: 'light' as const,
  notifications: true,
  maxConcurrentDownloads: 2 as const,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      
      setAutoDownload: (enabled: boolean) =>
        set({ autoDownload: enabled }),

      setAppMode: (mode: 'user' | 'admin') =>
        set({ appMode: mode }),
      
      setSaveLocation: (location: 'download' | 'custom') =>
        set({ saveLocation: location }),
      
      setTheme: (theme: 'light' | 'dark' | 'auto') =>
        set({ theme }),
      
      setNotifications: (enabled: boolean) =>
        set({ notifications: enabled }),

      setMaxConcurrentDownloads: (value: 1 | 2 | 3) =>
        set({ maxConcurrentDownloads: value }),

      resetSettings: () =>
        set(defaultSettings),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persistedState: any, version) => {
        return {
          ...defaultSettings,
          ...persistedState,
          appMode: persistedState?.appMode || defaultSettings.appMode,
          autoDownload: version < 1 ? true : persistedState?.autoDownload ?? true,
          maxConcurrentDownloads: persistedState?.maxConcurrentDownloads || defaultSettings.maxConcurrentDownloads,
        };
      },
    }
  )
);
