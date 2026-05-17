# Utils & Libraries Documentation

Comprehensive utilities and helper libraries for the YouTube/Instagram Video Downloader app.

## 📁 Structure

### `/src/utils/` - Core Utilities

#### **validators.ts** - Data Validation
```typescript
import { validators } from '@/utils';

validators.isValidUrl('https://example.com');
validators.isValidMediaUrl('https://youtube.com/watch?v=...');
validators.isValidEmail('user@example.com');
```

#### **stringUtils.ts** - String Operations
```typescript
import { stringUtils } from '@/utils';

stringUtils.truncate('long text...', 50);
stringUtils.formatBytes(1048576);           // '1 MB'
stringUtils.formatDuration(3665);           // '1:01:05'
stringUtils.toPascalCase('hello-world');    // 'HelloWorld'
stringUtils.toKebabCase('HelloWorld');      // 'hello-world'
```

#### **arrayUtils.ts** - Array Operations
```typescript
import { arrayUtils } from '@/utils';

arrayUtils.chunk([1, 2, 3, 4, 5], 2);       // [[1, 2], [3, 4], [5]]
arrayUtils.unique([1, 2, 2, 3]);            // [1, 2, 3]
arrayUtils.shuffle([1, 2, 3, 4, 5]);        // [3, 1, 4, 2, 5]
```

#### **objectUtils.ts** - Object Operations
```typescript
import { objectUtils } from '@/utils';

objectUtils.pick({ a: 1, b: 2, c: 3 }, 'a', 'b');
// { a: 1, b: 2 }

objectUtils.omit({ a: 1, b: 2, c: 3 }, 'c');
// { a: 1, b: 2 }

objectUtils.deepMerge({ x: { y: 1 } }, { x: { z: 2 } });
// { x: { y: 1, z: 2 } }
```

#### **asyncUtils.ts** - Async/Promise Operations
```typescript
import { asyncUtils } from '@/utils';

await asyncUtils.sleep(1000);                // Wait 1 second

const data = await asyncUtils.retry(
  () => fetchData(),
  { attempts: 3, delay: 1000, backoff: true }
);

const result = await asyncUtils.timeout(
  fetchData(),
  5000
);                                           // 5 second timeout
```

#### **dateUtils.ts** - Date Operations
```typescript
import { dateUtils } from '@/utils';

dateUtils.formatDate(new Date(), 'short');     // 'Jan 15'
dateUtils.getRelativeTime(new Date());         // '5 minutes ago'
dateUtils.isToday(new Date());                 // true
dateUtils.getDaysDifference(date1, date2);     // 7
dateUtils.addDays(new Date(), 5);
dateUtils.formatDurationFromSeconds(3665);     // '01:01:05'
```

#### **mediaUtils.ts** - Media/Video Operations
```typescript
import { mediaUtils } from '@/utils';

mediaUtils.getPlatformFromUrl('youtube.com/watch?v=...');
// 'youtube'

mediaUtils.extractYouTubeId('youtube.com/watch?v=dQw4w9WgXcQ');
// 'dQw4w9WgXcQ'

mediaUtils.isValidMediaUrl('https://instagram.com/p/...');
// true

mediaUtils.estimateDownloadSize(3600, '1080p');
// 2700 MB

mediaUtils.sanitizeFilename('My Video <2024>.mp4');
// 'My_Video_2024.mp4'
```

#### **errorHandler.ts** - Error Management
```typescript
import { errorHandler, type AppError } from '@/utils';

try {
  // some operation
} catch (error) {
  const appError = errorHandler.createAppError(error);
  console.error(appError.userMessage);
  
  if (errorHandler.isRetriableError(appError)) {
    // Retry logic
  }
}

// Safe execution with fallback
const { data, error } = await errorHandler.handleSafely(
  () => fetchData(),
  defaultValue
);
```

#### **logger.ts** - Logging & Monitoring
```typescript
import { logger, performanceMonitor, eventTracker } from '@/utils';

// Logging with levels
logger.debug('Debug message', { data: 'value' });
logger.info('Info message');
logger.warn('Warning message');
logger.error('Error message');

// Child loggers with context
const componentLogger = logger.createChildLogger('HomeScreen');
componentLogger.info('Component loaded');

// Performance monitoring
performanceMonitor.start('data-fetch');
await fetchData();
const duration = performanceMonitor.end('data-fetch');
// 156.23ms

// Event tracking
eventTracker.trackScreenView('HomeScreen');
eventTracker.trackAction('download-started', { quality: '1080p' });
eventTracker.trackError(error, { context: 'api-call' });
```

#### **cache.ts** - Caching & Memoization
```typescript
import { Cache, memoize, debounce, throttle } from '@/utils';

// Simple cache
const cache = new Cache({ ttl: 60000, maxSize: 100 });
cache.set('key', value);
const val = cache.get('key');

// Memoized function
const expensiveOp = memoize((id: string) => {
  return fetchFromAPI(id);
}, { ttl: 30000 });

const result = expensiveOp('123');  // Cached for 30s

// Debounce (execute after delay, once)
const handleSearch = debounce((query: string) => {
  searchAPI(query);
}, 300);

handleSearch('react');  // Won't execute until 300ms of inactivity

// Throttle (execute max once per interval)
const handleScroll = throttle((offset: number) => {
  updatePosition(offset);
}, 100);

// Request deduplication
const data = await requestDeduplicator.execute('fetch-user-123', () => {
  return fetchUser(123);
});
```

#### **fileUtils.ts** - File Operations
```typescript
import { fileUtils, downloadPaths } from '@/utils';

fileUtils.getFileSizeLabel(1048576);        // '1 MB'
fileUtils.isFileSizeValid(5000000, 500);    // true (< 500MB)
fileUtils.sanitizeFilename('My <Video>.mp4');
// 'My_Video.mp4'

fileUtils.getMimeType('video.mp4');         // 'video/mp4'
fileUtils.isVideoFile('movie.mkv');         // true
fileUtils.isAudioFile('song.mp3');          // true

fileUtils.getDownloadPath('video');         // 'Downloads/Videos'
fileUtils.sortFiles(files, 'size', false);  // Sort by size descending

// Download path management
downloadPaths.getVideoDir();                // 'Downloads/Videos'
downloadPaths.getAudioDir();                // 'Downloads/Audio'
```

### `/src/lib/` - Library Functions

#### **animations.ts** - Reusable Animations
```typescript
import { animations, easings } from '@/lib/animations';
import Animated, { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';

// Easing presets
const easing = easings.sine.inOut;

// Animation factories
const animatedValue = useSharedValue(0);

// Fade in animation
Animated.timing(animatedValue, {
  toValue: 1,
  duration: animations.fadeIn.duration,
  easing: animations.fadeIn.easing,
}).start();

// Usage in styles
const animatedStyle = useAnimatedStyle(() => ({
  opacity: animatedValue.value,
}));
```

#### **hooks.ts** - Custom Hooks
See [hooks documentation](#hooks)

#### **async.ts** - Async Utilities
See [async utilities](#asyncutilists)

## 🎯 Common Patterns

### Data Validation Pipeline
```typescript
import { validators, errorHandler } from '@/utils';

const validateAndProcess = async (url: string) => {
  if (!validators.isValidUrl(url)) {
    throw new Error('Invalid URL format');
  }
  
  if (!validators.isValidMediaUrl(url)) {
    throw new Error('Not a media URL');
  }
  
  return await processMedia(url);
};

// Usage with error handling
const { data, error } = await errorHandler.handleSafely(
  () => validateAndProcess(userInput)
);
```

### Memoized API Call
```typescript
import { asyncMemoize, requestDeduplicator } from '@/utils';

const fetchUserMemoized = asyncMemoize(
  (userId: string) => api.getUser(userId),
  { ttl: 60000 }
);

// Deduplicate simultaneous requests
const user = await requestDeduplicator.execute(
  `user-${userId}`,
  () => fetchUserMemoized(userId)
);
```

### Performance Monitoring
```typescript
import { performanceMonitor, logger } from '@/utils';

export const withPerfMonitoring = async (
  label: string,
  fn: () => Promise<any>
) => {
  performanceMonitor.start(label);
  try {
    const result = await fn();
    const duration = performanceMonitor.end(label);
    logger.info(`Operation completed`, { label, duration });
    return result;
  } catch (error) {
    performanceMonitor.end(label);
    throw error;
  }
};
```

### Debounced Search
```typescript
import { debounce } from '@/utils';

const handleSearch = debounce((query: string) => {
  if (query.length < 2) return;
  performSearch(query);
}, 500);

// In component
<TextInput onChange={(e) => handleSearch(e.nativeEvent.text)} />
```

## 📊 Utility Statistics

- **Validators**: 3 core functions
- **String Utils**: 5 functions
- **Array Utils**: 3 functions
- **Object Utils**: 3 functions
- **Async Utils**: 3 functions
- **Date Utils**: 12 functions
- **Media Utils**: 15 functions
- **Error Handler**: 10+ functions
- **Logger**: 3 loggers (Logger, PerformanceMonitor, EventTracker)
- **Cache**: 7 functions + classes
- **File Utils**: 25+ functions
- **Total**: 100+ utility functions

## 🚀 Performance Optimization

- Automatic memoization with TTL
- Request deduplication for concurrent identical requests
- Debouncing for high-frequency events
- Throttling for continuous operations
- Resource pooling for limited resources
- Batch processing for bulk operations
- Performance monitoring built-in
- Memory-efficient caching with size limits

## 🔒 Best Practices

1. **Always use errorHandler for API calls**
   ```typescript
   const { data, error } = await errorHandler.handleSafely(fetchData);
   ```

2. **Use logger for debugging**
   ```typescript
   const logger = logger.createChildLogger('MyComponent');
   logger.info('Event occurred', metadata);
   ```

3. **Leverage caching for expensive operations**
   ```typescript
   const cached = asyncMemoize(expensiveOperation, { ttl: 30000 });
   ```

4. **Monitor performance**
   ```typescript
   performanceMonitor.start('api-call');
   // ... operation ...
   performanceMonitor.end('api-call');
   ```

5. **Deduplicate simultaneous requests**
   ```typescript
   const result = await requestDeduplicator.execute(key, fetcher);
   ```

## 📚 Related Documentation

- [Services](/src/services/README.md)
- [Hooks](/src/hooks/README.md)
- [Components](/src/components/README.md)
- [Stores](/src/stores/README.md)
- [Types](/src/types/README.md)
