/**
 * Caching and memoization utilities for performance optimization
 */

export interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
  maxSize?: number; // Maximum number of items in cache
}

export interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl?: number;
}

/**
 * Simple in-memory cache with TTL support
 */
class Cache<T> {
  private cache: Map<string, CacheEntry<T>> = new Map();
  private maxSize: number;
  private ttl?: number;

  constructor(options: CacheOptions = {}) {
    this.maxSize = options.maxSize || 100;
    this.ttl = options.ttl;
  }

  /**
   * Check if cache entry is still valid
   */
  private isValid(entry: CacheEntry<T>): boolean {
    if (!entry.ttl) return true;
    return Date.now() - entry.timestamp < entry.ttl;
  }

  /**
   * Get value from cache
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (!this.isValid(entry)) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  /**
   * Set value in cache
   */
  set(key: string, value: T, ttl?: number): void {
    // Remove oldest entry if cache is full
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl: ttl || this.ttl,
    });
  }

  /**
   * Check if key exists and is valid
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Delete cache entry
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get all valid entries
   */
  getAll(): Record<string, T> {
    const result: Record<string, T> = {};
    this.cache.forEach((entry, key) => {
      if (this.isValid(entry)) {
        result[key] = entry.value;
      }
    });
    return result;
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Clean expired entries
   */
  cleanup(): number {
    let removed = 0;
    this.cache.forEach((entry, key) => {
      if (!this.isValid(entry)) {
        this.cache.delete(key);
        removed++;
      }
    });
    return removed;
  }
}

/**
 * Memoization utility for functions
 */
export const memoize = <T extends (...args: any[]) => any>(
  fn: T,
  options: CacheOptions & { keyGenerator?: (...args: Parameters<T>) => string } = {}
): T => {
  const cache = new Cache(options);
  const keyGenerator = options.keyGenerator || ((...args: any[]) => JSON.stringify(args));

  return ((...args: Parameters<T>) => {
    const key = keyGenerator(...args);
    const cached = cache.get(key);

    if (cached !== null) {
      return cached;
    }

    const result = fn(...args);
    cache.set(key, result);
    return result;
  }) as T;
};

/**
 * Async memoization utility
 */
export const asyncMemoize = <T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options: CacheOptions & { keyGenerator?: (...args: Parameters<T>) => string } = {}
): T => {
  const cache = new Cache(options);
  const keyGenerator = options.keyGenerator || ((...args: any[]) => JSON.stringify(args));

  return (async (...args: Parameters<T>) => {
    const key = keyGenerator(...args);
    const cached = cache.get(key);

    if (cached !== null) {
      return cached;
    }

    const result = await fn(...args);
    cache.set(key, result);
    return result;
  }) as T;
};

/**
 * Debounce utility
 */
export const debounce = <T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void => {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delayMs);
  };
};

/**
 * Throttle utility
 */
export const throttle = <T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void => {
  let lastCall = 0;
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    const timeSinceLastCall = now - lastCall;

    if (timeSinceLastCall >= delayMs) {
      lastCall = now;
      fn(...args);
    } else {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        fn(...args);
      }, delayMs - timeSinceLastCall);
    }
  };
};

/**
 * Request deduplication for async operations
 */
class RequestDeduplicator {
  private pendingRequests: Map<string, Promise<any>> = new Map();

  /**
   * Execute function with request deduplication
   */
  async execute<T>(
    key: string,
    fn: () => Promise<T>
  ): Promise<T> {
    // If request is already pending, return the same promise
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key)!;
    }

    // Create new promise and store it
    const promise = fn()
      .then(result => {
        this.pendingRequests.delete(key);
        return result;
      })
      .catch(error => {
        this.pendingRequests.delete(key);
        throw error;
      });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  /**
   * Cancel pending request
   */
  cancel(key: string): void {
    this.pendingRequests.delete(key);
  }

  /**
   * Clear all pending requests
   */
  clearAll(): void {
    this.pendingRequests.clear();
  }

  /**
   * Get pending request count
   */
  getPendingCount(): number {
    return this.pendingRequests.size;
  }
}

export const requestDeduplicator = new RequestDeduplicator();

/**
 * Resource pool for managing limited resources
 */
class ResourcePool<T> {
  private available: T[] = [];
  private inUse: Set<T> = new Set();
  private factory: () => T | Promise<T>;

  constructor(size: number, factory: () => T | Promise<T>) {
    this.factory = factory;
  }

  /**
   * Acquire resource from pool
   */
  async acquire(): Promise<T> {
    if (this.available.length > 0) {
      const resource = this.available.pop()!;
      this.inUse.add(resource);
      return resource;
    }

    const resource = await Promise.resolve(this.factory());
    this.inUse.add(resource);
    return resource;
  }

  /**
   * Release resource back to pool
   */
  release(resource: T): void {
    this.inUse.delete(resource);
    this.available.push(resource);
  }

  /**
   * Get pool statistics
   */
  getStats(): { available: number; inUse: number } {
    return {
      available: this.available.length,
      inUse: this.inUse.size,
    };
  }

  /**
   * Clear pool
   */
  clear(): void {
    this.available = [];
    this.inUse.clear();
  }
}

export { Cache, ResourcePool };

/**
 * Batch operations for efficiency
 */
class Batcher<T, R> {
  private queue: T[] = [];
  private timer: NodeJS.Timeout | null = null;
  private batchSize: number;
  private batchDelayMs: number;
  private processor: (batch: T[]) => Promise<R[]>;

  constructor(
    batchSize: number,
    batchDelayMs: number,
    processor: (batch: T[]) => Promise<R[]>
  ) {
    this.batchSize = batchSize;
    this.batchDelayMs = batchDelayMs;
    this.processor = processor;
  }

  /**
   * Add item to batch queue
   */
  async add(item: T): Promise<R> {
    this.queue.push(item);

    if (this.queue.length >= this.batchSize) {
      return this.flush();
    }

    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.batchDelayMs);
    }

    return new Promise(() => {}); // Wait for flush
  }

  /**
   * Process queued batch
   */
  private async flush(): Promise<R> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.queue.length === 0) {
      return {} as R;
    }

    const batch = this.queue.splice(0, this.batchSize);
    const results = await this.processor(batch);
    return results[results.length - 1];
  }

  /**
   * Get queue size
   */
  getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Clear queue
   */
  clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.queue = [];
  }
}

export { Batcher };
