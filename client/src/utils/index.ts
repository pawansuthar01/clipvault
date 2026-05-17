/**
 * Validation utilities
 */
export const validators = {
  isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },

  isValidMediaUrl(url: string): boolean {
    const supportedExtensions = [
      '.mp4', '.mkv', '.webm', '.avi', '.mov',
      '.mp3', '.wav', '.aac', '.flac',
    ];
    const pathname = new URL(url).pathname.toLowerCase();
    return supportedExtensions.some((ext) => pathname.endsWith(ext));
  },

  isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },
};

/**
 * String utilities
 */
export const stringUtils = {
  truncate(str: string, maxLength: number = 50): string {
    return str.length > maxLength ? `${str.substring(0, maxLength)}...` : str;
  },

  formatBytes(bytes: number, decimals: number = 2): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * Math.pow(10, dm)) / Math.pow(10, dm) + ' ' + sizes[i];
  },

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  },

  toPascalCase(str: string): string {
    return str
      .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
      .replace(/^(.)/, (match) => match.toUpperCase());
  },

  toKebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();
  },
};

/**
 * Array utilities
 */
export const arrayUtils = {
  chunk<T>(arr: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size));
    }
    return chunks;
  },

  unique<T>(arr: T[]): T[] {
    return Array.from(new Set(arr));
  },

  shuffle<T>(arr: T[]): T[] {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },
};

/**
 * Object utilities
 */
export const objectUtils = {
  pick<T, K extends keyof T>(obj: T, ...keys: K[]): Pick<T, K> {
    const result = {} as Pick<T, K>;
    keys.forEach((key) => {
      result[key] = obj[key];
    });
    return result;
  },

  omit<T, K extends keyof T>(obj: T, ...keys: K[]): Omit<T, K> {
    const result = { ...obj };
    keys.forEach((key) => {
      delete result[key];
    });
    return result;
  },

  deepMerge<T>(target: T, source: Partial<T>): T {
    const result = { ...target };
    Object.keys(source).forEach((key) => {
      const targetValue = target[key as keyof T];
      const sourceValue = source[key as keyof T];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        result[key as keyof T] = objectUtils.deepMerge(targetValue, sourceValue);
      } else {
        result[key as keyof T] = sourceValue as any;
      }
    });
    return result;
  },
};

/**
 * Async utilities
 */
export const asyncUtils = {
  sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  async retry<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        if (i < maxRetries - 1) {
          await asyncUtils.sleep(delayMs * Math.pow(2, i));
        }
      }
    }

    throw lastError || new Error('Max retries exceeded');
  },

  timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Operation timed out')), ms)
      ),
    ]);
  },
};

export * from './validation';
export { dateUtils } from './dateUtils';
export { mediaUtils } from './mediaUtils';
export { errorHandler, type AppError, type ErrorType } from './errorHandler';
export { logger, performanceMonitor, eventTracker, type LogLevel, type LogEntry } from './logger';
export {
  memoize,
  asyncMemoize,
  debounce,
  throttle,
  requestDeduplicator,
  Cache,
  ResourcePool,
  Batcher,
  type CacheOptions,
  type CacheEntry,
} from './cache';
export { fileUtils, downloadPaths, type FileInfo, type DirectoryInfo } from './fileUtils';
