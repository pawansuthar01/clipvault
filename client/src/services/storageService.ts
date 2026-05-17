import AsyncStorage from '@react-native-async-storage/async-storage';

interface StorageValue {
  [key: string]: any;
}

export const storageService = {
  async setItem(key: string, value: any): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await AsyncStorage.setItem(key, serialized);
    } catch (error) {
      console.error(`Storage setItem error for key "${key}":`, error);
    }
  },

  async getItem<T = any>(key: string, fallback?: T): Promise<T | null> {
    try {
      const item = await AsyncStorage.getItem(key);
      if (item === null) return fallback ?? null;
      return JSON.parse(item) as T;
    } catch (error) {
      console.error(`Storage getItem error for key "${key}":`, error);
      return fallback ?? null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Storage removeItem error for key "${key}":`, error);
    }
  },

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Storage clear error:', error);
    }
  },

  async multiSet(items: Array<[string, any]>): Promise<void> {
    try {
      const serialized = items.map(([key, value]) => [key, JSON.stringify(value)]);
      await AsyncStorage.multiSet(serialized as any);
    } catch (error) {
      console.error('Storage multiSet error:', error);
    }
  },

  async multiGet(keys: string[]): Promise<Record<string, any>> {
    try {
      const result = await AsyncStorage.multiGet(keys);
      const parsed: Record<string, any> = {};
      result.forEach(([key, value]) => {
        if (value !== null) {
          parsed[key] = JSON.parse(value);
        }
      });
      return parsed;
    } catch (error) {
      console.error('Storage multiGet error:', error);
      return {};
    }
  },
};
