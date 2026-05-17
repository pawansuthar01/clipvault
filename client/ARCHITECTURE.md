# App Architecture Documentation

Complete React Native app architecture for YouTube/Instagram Video Downloader.

## 🏗️ Architecture Overview

```
yt-video-dow/
├── src/
│   ├── theme/                 # Design tokens & theming
│   ├── types/                 # TypeScript definitions
│   ├── stores/                # Zustand state management
│   ├── navigation/            # React Navigation structure
│   ├── screens/               # Screen components
│   ├── components/            # Reusable UI components
│   ├── services/              # Business logic services
│   ├── hooks/                 # Custom React hooks
│   ├── utils/                 # Utility functions (100+ helpers)
│   ├── lib/                   # Animation & misc libraries
│   ├── constants/             # App constants
│   └── data/                  # Static/mock data
├── App.tsx                    # Entry point
├── app.json                   # Expo config
└── package.json               # Dependencies
```

## 🎨 Theme System (`/src/theme/`)

### Colors (`colors.ts`)
- **Primary**: Red accent (#E53935)
- **Backgrounds**: Black (#000000), Surface (#1A1A1A)
- **Text**: White primary, secondary, tertiary with opacity
- **Status**: Done (green), Progress (red), Error (red)
- **Thumbnails**: 10 color variations for visual diversity

### Typography (`tokens.ts`)
- **Display Font**: Syne (heading 1-2, display)
- **Body Font**: DM Sans (all body text, captions)
- **Sizes**: xs (12px) → massive (48px)
- **Line Heights**: Optimized for readability

### Spacing Scale (`tokens.ts`)
- **Base**: 4px increments
- **Range**: 4px → 52px
- **Consistent padding/margin throughout

### Shadows (`tokens.ts`)
- **Elevation**: xs, sm, md, lg, xl
- **Platform**: iOS iOS shadow styles

### Border Radius (`tokens.ts`)
- **Presets**: sm (8px), md (12px), lg (16px), full (9999px)

## 🗂️ Type System (`/src/types/`)

### Navigation Types (`navigation.ts`)
```typescript
export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  MainTabs: undefined;
};

export type MainTabsParamList = {
  Home: undefined;
  History: undefined;
  Saved: undefined;
  Settings: undefined;
};
```

**Type Safety**: Full TypeScript coverage with NativeStackNavigationProp for all screens.

## 🎯 State Management (`/src/stores/`)

### Onboarding Store
- **Persistent**: Saved to AsyncStorage
- **State**:
  - `hasSeenOnboarding`: boolean (main flag)
  - `currentSlide`: number (0-2)
  - `completedSteps`: string[] array
- **Methods**: markOnboardingComplete(), setPrefencesslide()

### Downloads Store
- **Persistent**: All data saved to AsyncStorage
- **State**:
  - `selectedFormat`: 'video' | 'audio' | 'shorts'
  - `selectedQuality`: string (format-specific)
  - `downloads`: DownloadItem[]
- **Methods**: addDownload(), updateProgress(), setFormat(), setQuality()

### Settings Store
- **Persistent**: All preferences saved
- **State**:
  - `autoDownload`: boolean
  - `saveLocation`: string
  - `theme`: 'light' | 'dark'
  - `notificationsEnabled`: boolean
- **Methods**: All setters with immediate persistence

**Architecture**: Zustand + AsyncStorage middleware for automatic persistence on every state change.

## 🧭 Navigation (`/src/navigation/`)

### RootNavigator
```
Splash (2s animation)
  ↓ (checks hasSeenOnboarding)
  ├→ if false: Onboarding (3-slide carousel)
  └→ if true: MainTabs
```

**Features**:
- Automatic routing based on onboarding state
- Persisted state survives app restarts
- Clean separation of concerns

### BottomTabNavigator
```
MainTabs (after onboarding)
├→ Home (import interface + history)
├→ History (all downloads)
├→ Saved (bookmarked items)
└→ Settings (preferences)
```

**Tab Configuration**:
- Icon from @expo/vector-icons
- Active/inactive colors from theme
- Proper accessibility labels

## 🎬 Screens (`/src/screens/`)

### Splash Screen
- Animated logo fade-in (2 seconds)
- Checks onboarding completion
- Routes to appropriate next screen

### Onboarding
- 3-slide carousel with:
  - Art section with icon overlay
  - Description card with benefits
  - Animated dot indicators
  - Next button (red accent)
  - Skip button (secondary)
- Persists completion state
- One-time experience

### Home Screen
- **URL Input**: URLInputCard with paste button
- **Format Selector**: Video | Audio | Shorts toggle
- **Quality Selector**: Scrollable quality options
- **Import Button**: Primary action button
- **Download History**: Displays active/completed downloads
- **State Integration**: Uses downloads store

### History Screen
- Lists all downloads (past 30 days)
- Filters by status
- Date grouping
- File size indicators
- Playback/share actions

### Saved Screen
- Bookmarked items
- Quick re-download from saved
- Bulk management
- Sort/filter options

### Settings Screen
- **Toggles**:
  - Auto Download
  - Notifications
- **Selection**:
  - Theme preference
  - Save location
- **Legal**: Links to T&C, Privacy
- **About**: App version, credits

## 🧩 Reusable Components (`/src/components/`)

### Button
- **Variants**: primary (red), secondary (dark), tertiary (outline)
- **Sizes**: sm, md, lg
- **Features**: Icon support, loading state, full-width option
- **Type Safe**: Strict prop validation

### Chip
- **Purpose**: Segmented selection control
- **Variants**: Filled active, outline inactive
- **Sizes**: default (40px), small (36px)
- **Features**: Touch feedback, active border highlight

### DotIndicator
- **Purpose**: Pagination dots for onboarding
- **Animation**: Smooth growth to 20px when active
- **Styling**: Inactive (6px), active (20px)

### Badge
- **Purpose**: Status indicators
- **States**: done (green), progress (red), error (red)
- **Usage**: Download status, completion tags

### URLInputCard
- **Input Field**: TextInput with placeholder
- **Paste Button**: Integrates with clipboard service
- **Validation**: Real-time URL checking
- **Feedback**: Visual and text validation states

### FormatSelector
- **Options**: Video | Audio | Shorts (row layout)
- **Active State**: Red border + highlight
- **Touch Feedback**: Opacity animation
- **State Integration**: Updates downloads store

### QualitySelector
- **Layout**: Horizontal scroll
- **Options**: Format-specific qualities
  - Video: 4K, 1440p, 1080p, 720p, 480p, 360p, 240p, 144p
  - Audio: MP3 320kbps, 192kbps, 128kbps; AAC; FLAC
  - Shorts: Wide format support
- **Selection**: Chip highlights active quality

### DownloadProgressCard
- **Components**: Title, metadata, progress bar
- **Progress**: 0-100% with percentage text
- **Status**: Loading, downloading, pause status

### DownloadHistoryCard
- **Thumbnail**: Platform-specific color coding
- **Title**: Download name (truncated)
- **Meta**: Format, quality, file size
- **Status Badge**: Visual status indicator
- **Progress**: Shows active download progress
- **Actions**: Play, share, delete buttons

### SectionHeader
- **Title**: Bold display text
- **Subtitle**: Optional secondary text
- **Spacing**: Proper padding/margins
- **Styling**: Uses typography tokens

### EmptyState
- **Icon**: Large illustration/icon
- **Title**: Primary message
- **Subtitle**: Help text
- **Action**: Optional button

### Index (Barrel Export)
Single import point for all 11 components:
```typescript
import {
  Button, Chip, DotIndicator, Badge,
  URLInputCard, FormatSelector, QualitySelector,
  DownloadProgressCard, DownloadHistoryCard,
  SectionHeader, EmptyState
} from '@/components';
```

## 🔧 Services (`/src/services/`)

### ClipboardService
- **Methods**:
  - `paste()`: Returns string from clipboard
  - `copy(text)`: Copies text to clipboard
- **Integration**: Uses expo-clipboard
- **Error Handling**: Graceful fallback if unavailable

### StorageService
- **Middleware**: AsyncStorage wrapper
- **Features**:
  - JSON serialization
  - Multi-key operations
  - Error handling
  - Key clearing utilities
- **Usage**: Backing store for Zustand persistence

### MockDownloaderService
- **Simulation**:
  - 800ms fetch delay (realistic)
  - 7-step progress loop (gradual progression)
  - URL validation with extension parsing
- **Methods**:
  - `fetchMediaInfo()`: Get metadata
  - `startDownload()`: Simulate download
  - `isValidMediaUrl()`: Validate URLs
  - `getSuggestedFilename()`: Extract download name

## 🪝 Custom Hooks (`/src/hooks/`)

### useClipboard
**Purpose**: Clipboard access with error handling
```typescript
const { paste, copy } = useClipboard();
await paste();   // Get clipboard content
await copy('text');  // Copy to clipboard
```

### useAsync
**Purpose**: Generic async state management
```typescript
const { data, loading, error } = useAsync(
  async () => await fetchData(),
  { immediate: true }  // Auto-run on mount
);
```

## 📦 Utilities (`/src/utils/` - 100+ helpers)

### Core Utilities
- **validators**: URL, media URL, email validation
- **stringUtils**: truncate, formatBytes, formatDuration, case conversion
- **arrayUtils**: chunk, unique, shuffle
- **objectUtils**: pick, omit, deepMerge
- **asyncUtils**: sleep, retry, timeout

### Advanced Utilities
- **dateUtils**: 12+ date operations (formatting, relative time, calculations)
- **mediaUtils**: 15+ media operations (platform detection, metadata extraction, filename generation)
- **errorHandler**: Comprehensive error management with user-friendly messages
- **logger**: 3 logging systems (Logger, PerformanceMonitor, EventTracker)
- **cache**: Memoization, debouncing, throttling, request deduplication
- **fileUtils**: 25+ file operations for downloads and storage

### Performance Tools
- **Memoization**: `memoize()`, `asyncMemoize()`
- **Debouncing**: `debounce()` (after delay, once)
- **Throttling**: `throttle()` (max once per interval)
- **Request Deduplication**: Prevent simultaneous identical requests
- **Performance Monitoring**: Built-in performance tracking

## 📚 Libraries (`/src/lib/`)

### Animations
- **Easing**: sine/cubic with in/out/inOut variants
- **Animations**: fadeIn, slideInUp, pulse, shake, bounce
- **Configuration**: Reusable animation presets

### Hooks (Additional)
**lib/hooks.ts**: Extended hook utilities
- useDebounce
- useThrottle
- useDebouncedValue
- useThrottledValue

### Async (Additional)
**lib/async.ts**: Advanced async patterns
- Retryable operations
- Timeout handling
- Promise batching

## ⚙️ Constants (`/src/constants/`)

```typescript
QUALITY_OPTIONS: {
  video: ['4k', '1440p', '1080p', '720p', '480p', '360p', '240p', '144p'],
  audio: ['mp3_320', 'mp3_192', 'mp3_128', 'aac'],
  shorts: [...]
}

SUPPORTED_FORMATS: ['mp4', 'mkv', 'webm', 'mp3', 'wav', ...]

ANIMATION_DURATIONS: {
  short: 200,
  medium: 300,
  long: 500
}

ASYNCSTORAGE_KEYS: {
  onboarding: '@app/onboarding',
  downloads: '@app/downloads',
  settings: '@app/settings'
}
```

## 📱 App Entry Point (`App.tsx`)

```typescript
<GestureHandlerRootView>
  <SafeAreaProvider>
    <StatusBar barStyle="light-content" backgroundColor="#000000" />
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  </SafeAreaProvider>
</GestureHandlerRootView>
```

**Setup Order**:
1. GestureHandler for swipe gestures
2. SafeArea for notch/status bar handling
3. StatusBar styling
4. Navigation container
5. Root navigation logic

## 📊 Data Flow

```
User Input (Home Screen)
  ↓
URLInputCard → validates URL
  ↓
FormatSelector → updates downloads store
  ↓
QualitySelector → updates downloads store
  ↓
Import Button → triggers mockDownloaderService
  ↓
Progress stored in downloads store
  ↓
DownloadHistoryCard displays progress reactively
  ↓
Completion → marked done in store
  ↓
History screen displays all downloads
```

## 🔄 State Persistence Flow

```
Component State Change
  ↓
Update Zustand Store
  ↓
Store triggers AsyncStorage middleware
  ↓
Data persisted to device storage
  ↓
App restarts/reopens
  ↓
Zustand hydrates from AsyncStorage
  ↓
Navigation uses hydrated state
  ↓
User sees same state as before
```

## 🎯 Feature Completeness

✅ **Fully Implemented**:
- Theme system (colors, typography, spacing)
- Navigation flow (Splash → Onboarding → MainTabs)
- Store architecture (3 persistent Zustand stores)
- Reusable components (11 UI primitives)
- Services layer (clipboard, storage, mock downloader)
- Custom hooks (useClipboard, useAsync)
- Utilities (100+ helper functions)
- TypeScript (strict mode, full type coverage)
- Animations (reusable animation library)
- Error handling (comprehensive error management)
- Logging (debate, performance, events)
- Performance optimization (caching, memoization)

⏳ **Partially Implemented**:
- History screen (placeholder → store integration)
- Saved screen (placeholder → bookmark feature)
- Download simulation (mock → real progress)
- Onboarding animations (basic → enhanced parallax)
- Settings UI (working → more refinement)

## 🚀 Performance Characteristics

- **Bundle Size**: Optimized with tree-shaking
- **Runtime Performance**: Memoization and caching built-in
- **Memory**: Efficient state management with Zustand
- **Storage**: Smart AsyncStorage usage with reasonable limits
- **Network**: Request deduplication prevents duplicate calls
- **Rendering**: Component memoization prevents unnecessary re-renders

## 🔐 Security Considerations

- **URL Validation**: Strict media URL validation
- **File Operations**: Safe filename sanitization
- **Error Messages**: User-friendly without exposing internals
- **Storage**: Sensitive data only in AsyncStorage (no API keys stored)
- **Permissions**: Proper permission handling for iOS/Android

## 📈 Scalability

- **Component-Based**: Easy to add new components
- **Store-Based**: Simple to add new Zustand stores
- **Service-Oriented**: Add services without changing existing code
- **Utility-Driven**: Reusable functions scale across app
- **Type-Safe**: TypeScript prevents runtime errors

## 🧪 Testing Strategy

Recommended test structure:
```
__tests__/
├── utils/          # Utility function tests
├── hooks/          # Custom hook tests
├── components/     # Component snapshot/behavior tests
├── services/       # Service mocking tests
├── stores/         # Store state tests
└── integration/    # End-to-end flows
```

## 📖 Documentation

- [Utils Documentation](UTILS_DOCUMENTATION.md)
- [Component Stories](src/components/README.md) (template)
- [Service Guide](src/services/README.md) (template)
- [Store Guide](src/stores/README.md) (template)
- [Hook Reference](src/hooks/README.md) (template)

## 🎓 Design Patterns Used

1. **Compound Components**: URLInputCard combines input + button
2. **Container/Presentational**: Screens as containers, components as presentational
3. **Custom Hooks**: Extraction of logic from components
4. **Factory Pattern**: Animation factories in lib/animations
5. **Singleton**: Logger, eventTracker, performanceMonitor
6. **Builder Pattern**: Error handler provides structured errors
7. **Decorator Pattern**: Memoize, debounce, throttle utilities
8. **Observer Pattern**: Zustand store subscriptions
9. **Facade Pattern**: Service layer abstracts implementation

## 🔗 Dependencies

**Core**:
- react-native
- react @18.2.0
- react-native-gesture-handler
- react-native-reanimated
- react-native-screens

**Navigation**:
- @react-navigation/native
- @react-navigation/native-stack
- @react-navigation/bottom-tabs

**State & Storage**:
- zustand @4.5.2
- @react-native-async-storage/async-storage

**Utilities**:
- expo-clipboard
- @expo/vector-icons

**Development**:
- TypeScript @5.4.5
- React Native CLI (included in Expo)

## ✨ Next Steps for Production

1. **Authentication**: Add user auth flow
2. **Backend Integration**: Connect real API endpoints
3. **Real Downloads**: Integrate actual video/audio downloader
4. **Push Notifications**: Notify on download completion
5. **Analytics**: Track user behavior
6. **Testing**: Write comprehensive tests
7. **CI/CD**: Setup automated builds
8. **App Store**: Prepare for iOS/Android release

---

**Last Updated**: 2024
**Version**: 1.0.0
**Status**: Ready for Feature Development
