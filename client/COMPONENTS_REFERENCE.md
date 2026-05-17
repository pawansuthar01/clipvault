# Component Library Reference

Complete guide to all reusable UI components in the app.

## 📦 Components Overview

| Component | Purpose | Type | Variants |
|-----------|---------|------|----------|
| Button | Primary action | Primitive | primary, secondary, tertiary |
| Chip | Segmented selection | Primitive | filled, outline |
| DotIndicator | Pagination | Primitive | active, inactive |
| Badge | Status indicator | Primitive | done, progress, error |
| URLInputCard | URL input | Compound | default |
| FormatSelector | Format toggle | Compound | Video, Audio, Shorts |
| QualitySelector | Quality selection | Compound | Scrollable |
| DownloadProgressCard | Progress display | Compound | with progress bar |
| DownloadHistoryCard | Download item | Compound | with status |
| SectionHeader | Section title | Primitive | title, subtitle |
| EmptyState | Placeholder | Primitive | icon, title, subtitle |

## 🎨 Button Component

### Basic Usage
```typescript
import { Button } from '@/components';

<Button 
  title="Download" 
  onPress={() => console.log('Pressed')}
/>
```

### Variants

**Primary (Default - Red)**
```typescript
<Button 
  title="Download"
  variant="primary"
  onPress={handleDownload}
/>
```

**Secondary (Dark)**
```typescript
<Button 
  title="Cancel"
  variant="secondary"
  onPress={handleCancel}
/>
```

**Tertiary (Outline)**
```typescript
<Button 
  title="Learn More"
  variant="tertiary"
  onPress={handleLearn}
/>
```

### Sizes

```typescript
// Small (36px)
<Button title="Small" size="sm" />

// Medium (44px - Default)
<Button title="Medium" size="md" />

// Large (52px)
<Button title="Large" size="lg" />
```

### With Icons
```typescript
import { MaterialCommunityIcons } from '@expo/vector-icons';

<Button 
  title="Share"
  LeftIcon={<MaterialCommunityIcons name="share" />}
  onPress={share}
/>
```

### Loading State
```typescript
<Button 
  title="Downloading..." 
  loading={true}
  disabled={true}
/>
```

### Full Width
```typescript
<Button 
  title="Continue"
  fullWidth={true}
/>
```

### Props
```typescript
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  LeftIcon?: React.ReactNode;
  RightIcon?: React.ReactNode;
}
```

## 🔘 Chip Component

### Basic Usage
```typescript
import { Chip } from '@/components';

<Chip 
  options={['Option 1', 'Option 2', 'Option 3']}
  selectedIndex={0}
  onSelect={(index) => setSelected(index)}
/>
```

### With Custom Render
```typescript
interface Quality {
  id: string;
  label: string;
  resolution: number;
}

const qualities: Quality[] = [
  { id: '1', label: '1080p', resolution: 1080 },
  { id: '2', label: '720p', resolution: 720 },
];

<Chip 
  options={qualities}
  selectedIndex={0}
  onSelect={(index) => setQuality(qualities[index])}
  keyExtractor={(item) => item.id}
  labelExtractor={(item) => item.label}
/>
```

### Sizes
```typescript
// Default (40px)
<Chip {...props} size="default" />

// Small (36px)
<Chip {...props} size="small" />
```

### Props
```typescript
interface ChipProps<T = string> {
  options: T[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  size?: 'default' | 'small';
  keyExtractor?: (item: T) => string;
  labelExtractor?: (item: T) => string;
}
```

## ⭕ DotIndicator Component

### Basic Usage
```typescript
import { DotIndicator } from '@/components';

<DotIndicator 
  currentIndex={0}
  count={3}
/>
```

### For Carousel
```typescript
const [currentSlide, setCurrentSlide] = useState(0);

<FlatList
  data={slides}
  renderItem={renderSlide}
  onMomentumScrollEnd={(e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
    setCurrentSlide(index);
  }}
/>

<DotIndicator 
  currentIndex={currentSlide}
  count={slides.length}
/>
```

### Customization
```typescript
<DotIndicator 
  currentIndex={2}
  count={5}
  inactiveColor={theme.colors.surface}
  activeColor={theme.colors.primary}
/>
```

### Props
```typescript
interface DotIndicatorProps {
  currentIndex: number;
  count: number;
  inactiveColor?: string;
  activeColor?: string;
}
```

## 🏷️ Badge Component

### Basic Usage
```typescript
import { Badge } from '@/components';

// Done status (Green)
<Badge status="done" label="Complete" />

// Progress status (Red)
<Badge status="progress" label="Downloading..." />

// Error status (Red)
<Badge status="error" label="Failed" />
```

### Props
```typescript
interface BadgeProps {
  status: 'done' | 'progress' | 'error';
  label: string;
}
```

## 📝 URLInputCard Component

### Basic Usage
```typescript
import { URLInputCard } from '@/components';
import { useClipboard } from '@/hooks';

const { paste } = useClipboard();

<URLInputCard 
  value={urlInput}
  onChangeText={setUrlInput}
  onPaste={async () => {
    const clipboard = await paste();
    if (clipboard) setUrlInput(clipboard);
  }}
  placeholder="Paste video URL here"
/>
```

### With Validation
```typescript
import { validators } from '@/utils';

const handleChange = (text: string) => {
  setUrlInput(text);
  if (text && !validators.isValidMediaUrl(text)) {
    setError('Not a valid media URL');
  } else {
    setError('');
  }
};

<URLInputCard 
  value={urlInput}
  onChangeText={handleChange}
  onPaste={handlePaste}
  isValid={!error}
/>
```

### Props
```typescript
interface URLInputCardProps {
  value: string;
  onChangeText: (text: string) => void;
  onPaste: () => void;
  placeholder?: string;
  isValid?: boolean;
}
```

## 🎬 FormatSelector Component

### Basic Usage
```typescript
import { FormatSelector } from '@/components';

<FormatSelector 
  selectedFormat={format}
  onSelectFormat={setFormat}
/>
```

### With Store
```typescript
import { useDownloadsStore } from '@/stores/downloadsStore';

const { selectedFormat, setFormat } = useDownloadsStore();

<FormatSelector 
  selectedFormat={selectedFormat}
  onSelectFormat={setFormat}
/>
```

### Formats Available
- **Video**: Full resolution video downloads
- **Audio**: Audio extraction only
- **Shorts**: Short-form vertical video

### Props
```typescript
interface FormatSelectorProps {
  selectedFormat: 'video' | 'audio' | 'shorts';
  onSelectFormat: (format: 'video' | 'audio' | 'shorts') => void;
}
```

## 🎚️ QualitySelector Component

### Basic Usage
```typescript
import { QualitySelector } from '@/components';
import { QUALITY_OPTIONS } from '@/constants';

const qualities = QUALITY_OPTIONS.video;

<QualitySelector 
  qualities={qualities}
  selectedQuality={quality}
  onSelectQuality={setQuality}
/>
```

### Quality Options by Format

**Video Qualities**:
```
'4k', '1440p', '1080p', '720p', '480p', '360p', '240p', '144p'
```

**Audio Qualities**:
```
'mp3_320', 'mp3_192', 'mp3_128', 'aac', 'flac'
```

### Dynamic Quality Selection
```typescript
import { QUALITY_OPTIONS } from '@/constants';

const { selectedFormat, selectedQuality, setQuality } = useDownloadsStore();

const qualities = QUALITY_OPTIONS[selectedFormat];

const handleFormatChange = (format: string) => {
  setFormat(format);
  // Auto-select best quality for new format
  setQuality(qualities[0]);
};

<QualitySelector 
  qualities={qualities}
  selectedQuality={selectedQuality}
  onSelectQuality={setQuality}
/>
```

### Props
```typescript
interface QualitySelectorProps {
  qualities: string[];
  selectedQuality: string;
  onSelectQuality: (quality: string) => void;
}
```

## 📊 DownloadProgressCard Component

### Basic Usage
```typescript
import { DownloadProgressCard } from '@/components';

<DownloadProgressCard 
  title="My Video 2024"
  progress={75}
  metadata="1080p • 150 MB"
/>
```

### With Status
```typescript
<DownloadProgressCard 
  title="Song Download"
  progress={45}
  metadata="MP3 • 8.5 MB • 2m 30s remaining"
  status="downloading"
/>
```

### Props
```typescript
interface DownloadProgressCardProps {
  title: string;
  progress: number; // 0-100
  metadata?: string;
  status?: 'downloading' | 'paused' | 'queued';
}
```

## 📥 DownloadHistoryCard Component

### Basic Usage
```typescript
import { DownloadHistoryCard } from '@/components';

const item = {
  id: '1',
  title: 'My Video',
  platform: 'youtube' as const,
  format: 'video',
  quality: '1080p',
  fileSize: 157286400, // bytes
  progress: 100,
  status: 'done',
};

<DownloadHistoryCard 
  item={item}
  onPlay={() => console.log('Play')}
  onShare={() => console.log('Share')}
  onDelete={() => console.log('Delete')}
/>
```

### With Download Progress
```typescript
const downloadingItem = {
  ...item,
  progress: 65,
  status: 'downloading',
};

<DownloadHistoryCard 
  item={downloadingItem}
  onPause={() => pauseDownload()}
  onResume={() => resumeDownload()}
/>
```

### Props
```typescript
interface DownloadHistoryCardProps {
  item: DownloadItem;
  onPlay?: () => void;
  onShare?: () => void;
  onDelete?: () => void;
  onPause?: () => void;
  onResume?: () => void;
}

interface DownloadItem {
  id: string;
  title: string;
  platform: 'youtube' | 'instagram';
  format: 'video' | 'audio' | 'shorts' | 'reel';
  quality: string;
  fileSize: number;
  progress: number; // 0-100
  status: 'done' | 'downloading' | 'error' | 'paused';
}
```

## 📌 SectionHeader Component

### Basic Usage
```typescript
import { SectionHeader } from '@/components';

<SectionHeader title="Recent Downloads" />
```

### With Subtitle
```typescript
<SectionHeader 
  title="Download History"
  subtitle="Last 30 days"
/>
```

### Props
```typescript
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  RightElement?: React.ReactNode;
}
```

## 🚫 EmptyState Component

### Basic Usage
```typescript
import { EmptyState } from '@/components';
import { MaterialCommunityIcons } from '@expo/vector-icons';

<EmptyState 
  icon={<MaterialCommunityIcons name="folder-open" size={48} />}
  title="No Downloads"
  subtitle="Start by pasting a video URL above"
/>
```

### With Action
```typescript
<EmptyState 
  icon={<MaterialCommunityIcons name="heart-outline" size={48} />}
  title="No Saved Items"
  subtitle="Save videos to download later"
  actionButton={
    <Button 
      title="Browse Videos"
      onPress={navigateHome}
    />
  }
/>
```

### Props
```typescript
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actionButton?: React.ReactNode;
}
```

## 🔗 Compound Components

### Complete Download Flow with All Components

```typescript
import {
  Button,
  Chip,
  URLInputCard,
  FormatSelector,
  QualitySelector,
  DownloadProgressCard,
  DownloadHistoryCard,
  SectionHeader,
  EmptyState,
} from '@/components';

import { useClipboard } from '@/hooks';
import { useDownloadsStore } from '@/stores/downloadsStore';
import { QUALITY_OPTIONS } from '@/constants';

export const CompleteDownloadScreen = () => {
  const [urlInput, setUrlInput] = useState('');
  const { paste } = useClipboard();
  
  const {
    selectedFormat,
    selectedQuality,
    downloads,
    setFormat,
    setQuality,
    addDownload,
  } = useDownloadsStore();

  const handlePaste = async () => {
    const clipboard = await paste();
    if (clipboard) setUrlInput(clipboard);
  };

  const handleDownload = () => {
    if (!urlInput) return;
    
    addDownload({
      id: Date.now().toString(),
      title: urlInput.split('/').pop() || 'Download',
      platform: 'youtube',
      format: selectedFormat,
      quality: selectedQuality,
      fileSize: 0,
      progress: 0,
      status: 'downloading',
    });
    
    setUrlInput('');
  };

  return (
    <ScrollView>
      {/* Input Card */}
      <URLInputCard 
        value={urlInput}
        onChangeText={setUrlInput}
        onPaste={handlePaste}
      />
      
      {/* Format Selection */}
      <SectionHeader title="Format" />
      <FormatSelector 
        selectedFormat={selectedFormat}
        onSelectFormat={setFormat}
      />
      
      {/* Quality Selection */}
      <SectionHeader title="Quality" />
      <QualitySelector 
        qualities={QUALITY_OPTIONS[selectedFormat]}
        selectedQuality={selectedQuality}
        onSelectQuality={setQuality}
      />
      
      {/* Download Button */}
      <Button 
        title="Download"
        onPress={handleDownload}
        fullWidth
      />
      
      {/* Downloads List */}
      <SectionHeader title="Downloads" />
      {downloads.length === 0 ? (
        <EmptyState 
          icon={<.../>}
          title="No Downloads"
        />
      ) : (
        downloads.map(item => (
          <DownloadHistoryCard key={item.id} item={item} />
        ))
      )}
    </ScrollView>
  );
};
```

## 🎯 Component Best Practices

1. **Use Barrel Exports**
   ```typescript
   import { Button, Chip, Badge } from '@/components';
   ```

2. **Type All Props**
   ```typescript
   interface MyComponentProps {
     required: string;
     optional?: number;
     callback: (value: string) => void;
   }
   ```

3. **Use Theme Tokens**
   ```typescript
   backgroundColor: theme.colors.surface,
   paddingHorizontal: theme.spacing.md,
   ```

4. **Memoize Components**
   ```typescript
   export const MyComponent = React.memo(({props}) => {
     // Component code
   });
   ```

5. **Document Props**
   ```typescript
   /**
    * @component Button component for user actions
    * @param {ButtonProps} props
    * @example <Button title="Click me" />
    */
   ```

---

**Last Updated**: 2024
**Component Count**: 11
**Fully Documented**: ✅
