# Getting Started Guide

Complete setup and development guide for the YouTube/Instagram Video Downloader app.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (macOS) or Android Emulator

### Installation

```bash
# Clone repository
git clone <repo-url>
cd yt-video-dow

# Install dependencies
npm install
# or
yarn install

# Start development server
npm start
# or
npx expo start
```

### Running on Devices

```bash
# iOS Simulator
i

# Android Emulator
a

# Web (Experimental)
w

# Tunnel (External network)
expo start --tunnel
```

## 📁 Project Structure

```
src/
├── theme/              # Design system (colors, tokens)
├── types/              # TypeScript interfaces
├── navigation/         # React Navigation setup
├── stores/             # Zustand state management
├── screens/            # Screen components (Home, History, etc.)
├── components/         # Reusable UI components
├── services/           # Business logic (clipboard, storage, etc.)
├── hooks/              # Custom React hooks
├── utils/              # 100+ utility functions
├── lib/                # Animation and helper libraries
├── constants/          # App-wide constants
└── data/               # Mock data and fixtures
```

## 🎯 Common Tasks

### Adding a New Screen

1. **Create screen file**:
```typescript
// src/screens/NewScreen/index.tsx
import { View, Text } from 'react-native';
import { theme } from '@/theme';

export const NewScreen: React.FC = () => {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Text>New Screen</Text>
    </View>
  );
};
```

2. **Add to navigation type**:
```typescript
// src/types/navigation.ts
export type MainTabsParamList = {
  Home: undefined;
  History: undefined;
  Saved: undefined;
  Settings: undefined;
  NewScreen: undefined;  // Add here
};
```

3. **Add to navigator**:
```typescript
// src/navigation/BottomTabNavigator.tsx
<Tab.Screen name="NewScreen" component={NewScreen} />
```

### Creating a New Component

1. **Component file** (with TypeScript):
```typescript
// src/components/MyComponent.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/theme';

interface MyComponentProps {
  title: string;
  onPress?: () => void;
}

export const MyComponent: React.FC<MyComponentProps> = ({ title, onPress }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
  },
  title: {
    fontSize: theme.typography.md.fontSize,
    fontFamily: theme.typography.md.fontFamily,
    color: theme.colors.text.primary,
  },
});
```

2. **Export from barrel**:
```typescript
// src/components/index.ts
export { MyComponent } from './MyComponent';
```

### Adding State with Zustand

1. **Create store**:
```typescript
// src/stores/myStore.ts
import { create } from 'zustand';
import { persistAsync } from 'zustand/middleware';

interface MyState {
  value: string;
  setValue: (value: string) => void;
}

export const useMyStore = create<MyState>()(
  persistAsync(
    (set) => ({
      value: '',
      setValue: (value) => set({ value }),
    }),
    {
      name: '@app/my-store',
      storage: AsyncStorage,
    }
  )
);
```

2. **Use in component**:
```typescript
import { useMyStore } from '@/stores/myStore';

export const MyComponent = () => {
  const { value, setValue } = useMyStore();
  
  return (
    <Button 
      title={`Value: ${value}`}
      onPress={() => setValue('new value')}
    />
  );
};
```

### Creating a Custom Hook

```typescript
// src/hooks/useMyHook.ts
import { useEffect, useState } from 'react';

export const useMyHook = (initialValue: string) => {
  const [value, setValue] = useState(initialValue);
  
  useEffect(() => {
    console.log('Value changed:', value);
  }, [value]);
  
  return { value, setValue };
};
```

### Using Utilities

```typescript
import { 
  stringUtils, 
  validators, 
  asyncUtils,
  logger
} from '@/utils';

// String operations
const truncated = stringUtils.truncate('long text...', 50);

// Validation
if (validators.isValidUrl(url)) {
  // Process URL
}

// Async operations
await asyncUtils.sleep(1000);
const data = await asyncUtils.retry(fetchData);

// Logging
logger.info('User action', { action: 'download', quality: '1080p' });
```

## 🎨 Styling Guide

### Using Theme

```typescript
import { theme } from '@/theme';
import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
  },
  text: {
    ...theme.typography.md,
    color: theme.colors.text.primary,
  },
  button: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.md,
  },
});
```

### Colors Available
```typescript
theme.colors.{
  primary,              // Red accent
  background,           // Black
  surface,              // Dark gray
  text: {
    primary,            // White
    secondary,          // Gray
    tertiary,           // Light gray
  },
  status: {
    done,               // Green
    progress,           // Red
    error,              // Red
  },
  thumbnails: [...]     // 10 colors
}
```

### Typography Sizes
```typescript
theme.typography.{
  xs,                   // 12px
  sm,                   // 14px
  md,                   // 16px
  lg,                   // 18px
  xl,                   // 20px
  xxl,                  // 24px
  xxxl,                 // 32px
  massive               // 48px
}
```

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage
```

### Writing Tests

```typescript
// src/utils/__tests__/stringUtils.test.ts
import { stringUtils } from '@/utils';

describe('stringUtils', () => {
  it('truncates long strings', () => {
    const result = stringUtils.truncate('hello world', 8);
    expect(result).toBe('hello...');
  });

  it('formats bytes correctly', () => {
    expect(stringUtils.formatBytes(1024)).toBe('1 KB');
    expect(stringUtils.formatBytes(1048576)).toBe('1 MB');
  });
});
```

## 🐛 Debugging

### Using Logger

```typescript
import { logger } from '@/utils';

// Create context-specific logger
const screenLogger = logger.createChildLogger('HomeScreen');

screenLogger.debug('Component mounted');
screenLogger.info('User action', { action: 'search' });
screenLogger.warn('Network slow', { timeout: 5000 });
screenLogger.error('Request failed', { status: 500 });
```

### Performance Monitoring

```typescript
import { performanceMonitor } from '@/utils';

// Monitor function performance
performanceMonitor.start('api-call');
const result = await fetchData();
const duration = performanceMonitor.end('api-call');
console.log(`Took ${duration}ms`);

// Get all measurements
const stats = performanceMonitor.getMeasurements();
```

### Event Tracking

```typescript
import { eventTracker } from '@/utils';

// Track screen views
eventTracker.trackScreenView('HomeScreen');

// Track user actions
eventTracker.trackAction('download-pressed', { 
  quality: '1080p',
  platform: 'youtube'
});

// Track errors
eventTracker.trackError(new Error('API failed'), { 
  endpoint: '/download' 
});
```

## 🚨 Error Handling

### Handling Errors

```typescript
import { errorHandler } from '@/utils';

try {
  await fetchData();
} catch (error) {
  const appError = errorHandler.createAppError(error);
  
  // Show user-friendly message
  Alert.alert(
    'Error',
    appError.userMessage
  );
  
  // Log for debugging
  console.error(appError.message);
}
```

### Safe Async Execution

```typescript
// Option 1: Handle safely with fallback
const { data, error } = await errorHandler.handleSafely(
  () => fetchUserData(),
  defaultUserData
);

// Option 2: Create retry handler
const retryFetch = errorHandler.createRetryHandler(3, 1000);
try {
  const data = await retryFetch(() => fetchData());
} catch (error) {
  // Failed after retries
}
```

## 📦 Managing Dependencies

### Adding Packages

```bash
# Add runtime dependency
npm install packagename

# Add dev dependency
npm install --save-dev packagename

# Add Expo-specific package
expo install expo-package-name
```

### Updating Packages

```bash
# Check for updates
npm outdated

# Update all packages
npm update

# Update specific package
npm install packagename@latest
```

## 🔧 Environment Configuration

### Environment Variables

Create `.env` file:
```
API_BASE_URL=https://api.example.com
LOG_LEVEL=debug
ENABLE_ANALYTICS=true
```

Load in app:
```typescript
import { API_BASE_URL } from '@env';

const response = await fetch(`${API_BASE_URL}/download`);
```

## 🎬 Building for Production

### Build APK (Android)

```bash
eas build --platform android
```

### Build IPA (iOS)

```bash
eas build --platform ios
```

### Local build (if configured)

```bash
# Android
./gradlew assembleRelease

# iOS
xcodebuild -workspace ios/yt_video_dow.xcworkspace -scheme yt_video_dow -configuration Release
```

## 📋 Code Style

### TypeScript

- Use `interface` for object shapes
- Use `type` for discriminated unions
- Avoid `any` type
- Enable strict mode
- Use strict null checks

### Naming Conventions

- Components: PascalCase (`HomeScreen.tsx`)
- Utils/Functions: camelCase (`getUserData()`)
- Constants: UPPER_SNAKE_CASE (`MAX_RETRIES`)
- Private members: leading underscore (`_privateMethod()`)

### Formatting

Run prettier:
```bash
npm run format
```

Lint with ESLint:
```bash
npm run lint
npm run lint -- --fix
```

## 🆘 Common Issues

### Issue: Module not found

**Solution**: Clear cache and reinstall
```bash
rm -rf node_modules package-lock.json
npm install
npm start
```

### Issue: Metro bundler crashes

**Solution**: Reset cache
```bash
npx expo start --clear
```

### Issue: AsyncStorage data lost

**Solution**: Check storage key names in `src/constants/index.ts`
```typescript
// Verify ASYNCSTORAGE_KEYS are consistent
ASYNCSTORAGE_KEYS: {
  onboarding: '@app/onboarding',  // Don't change these
  downloads: '@app/downloads',
  settings: '@app/settings'
}
```

### Issue: Navigation fails

**Solution**: Verify navigation types in `src/types/navigation.ts`
```typescript
// Ensure all screens are typed
export type MainTabsParamList = {
  Home: undefined;
  // Add all tabs here
};
```

## 📚 Resources

- [React Native Docs](https://reactnative.dev)
- [Expo Documentation](https://docs.expo.dev)
- [React Navigation](https://reactnavigation.org)
- [Zustand](https://github.com/pmndrs/zustand)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)

## 💡 Tips & Tricks

### Hot Reload
- Save file and app automatically reloads (in most cases)
- If not working: Press `r` in terminal

### Clear App Storage
```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';

// Clear everything
await AsyncStorage.clear();

// Clear specific key
await AsyncStorage.removeItem('@app/downloads');
```

### Debug Network Requests
```typescript
import { logger } from '@/utils';

const originalFetch = global.fetch;
global.fetch = (...args) => {
  logger.debug('Network request', { url: args[0] });
  return originalFetch(...args);
};
```

### Memory Profiling
Use React DevTools:
```bash
npm install -g react-devtools
react-devtools
```

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/my-feature`
2. Make changes following code style
3. Test thoroughly
4. Commit: `git commit -am 'Add new feature'`
5. Push: `git push origin feature/my-feature`
6. Create Pull Request with description

## 📞 Support

- Check [ARCHITECTURE.md](ARCHITECTURE.md) for design patterns
- See [UTILS_DOCUMENTATION.md](UTILS_DOCUMENTATION.md) for utility reference
- Review existing components for patterns
- Check TypeScript types for guidance

---

**Last Updated**: 2024
**Version**: 1.0.0
