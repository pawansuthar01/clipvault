# Migration Guide: From Fake to Real Backend

## Overview

This guide explains how to replace the fake/mock download system with real backend-connected logic.

---

## PHASE 1: Replace Fake Metadata with Real API

### Current Implementation (REMOVE)

```typescript
// src/services/metadataService.ts
export const metadataService = {
  async fetchMetadata(url: string): Promise<MediaMetadata> {
    // FAKE DATA - TO BE REPLACED
    return {
      id: 'fake-id',
      title: 'Fake Video Title',
      thumbnail: MOCK_THUMBNAIL,
      duration: 600,
      platform: 'youtube',
      contentType: 'video',
    };
  }
};
```

### New Implementation (REPLACE WITH)

```typescript
// src/services/metadataService.ts
import { mediaAPIService } from '@/services/mediaAPIService';

export const metadataService = {
  async fetchMetadata(url: string): Promise<MediaMetadata> {
    // REAL: Fetch from backend API
    const mediaInfo = await mediaAPIService.fetchMediaInfo(url);
    
    if (!mediaInfo) {
      throw new Error('Failed to fetch media information');
    }

    return {
      id: mediaInfo.id,
      title: mediaInfo.title,
      thumbnail: mediaInfo.thumbnail,
      duration: mediaInfo.duration,
      platform: mediaInfo.platform,
      contentType: mediaInfo.contentType,
      description: mediaInfo.description,
      author: mediaInfo.author,
    };
  }
};
```

---

## PHASE 2: Replace Fake Quality Options

### Current Implementation (REMOVE)

```typescript
// src/screens/Home/index.tsx
const QUALITY_OPTIONS = [
  { label: '360p', value: '360p', fileSize: '~50MB' },
  { label: '720p', value: '720p', fileSize: '~150MB' },
  { label: '1080p', value: '1080p', fileSize: '~300MB' },
];
```

### New Implementation (REPLACE WITH)

```typescript
// src/screens/Home/index.tsx
import { mediaAPIService } from '@/services/mediaAPIService';

const QualityPickerModal = ({ mediaUrl, visible, onClose }: Props) => {
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && mediaUrl) {
      loadQualities();
    }
  }, [visible, mediaUrl]);

  const loadQualities = async () => {
    setLoading(true);
    try {
      // REAL: Fetch qualities from backend
      const options = await mediaAPIService.getQualityOptions(mediaUrl);
      setQualities(options);
    } catch (error) {
      console.error('Failed to load qualities:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} onRequestClose={onClose}>
      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={qualities}
          renderItem={({ item }) => (
            <QualityOption quality={item} onSelect={() => handleSelect(item)} />
          )}
          keyExtractor={(item) => item.id}
        />
      )}
    </Modal>
  );
};
```

---

## PHASE 3: Replace Fake Download System

### Current Implementation (REMOVE)

```typescript
// src/services/mockDownloaderService.ts
export const mockDownloaderService = {
  async downloadMedia(params) {
    // FAKE: Simulate progress every 500ms
    let progress = 0;
    while (progress < 100) {
      progress += Math.random() * 30;
      // Fake progress event
      listeners.forEach(l => l({ progress }));
      await delay(500);
    }
    // FAKE: Return downloaded file path
    return { success: true, filePath: '/fake/path' };
  }
};
```

### New Implementation (REPLACE WITH)

```typescript
// src/services/realDownloaderService.ts
import { mediaAPIService } from '@/services/mediaAPIService';

class RealDownloaderService {
  private progressListeners = new Map<string, (progress: DownloadProgress) => void>();

  async downloadMedia(params: {
    mediaUrl: string;
    quality: string;
    format: string;
    audioOnly?: boolean;
  }): Promise<{ success: boolean; downloadId: string }> {
    try {
      // REAL: Start download via backend API
      const response = await mediaAPIService.startDownload({
        mediaUrl: params.mediaUrl,
        quality: params.quality,
        format: params.format,
        audioOnly: params.audioOnly || false,
      });

      if (!response) {
        throw new Error('Failed to start download');
      }

      const { downloadId } = response;

      // REAL: Poll backend for progress updates
      this.pollDownloadProgress(downloadId);

      return { success: true, downloadId };
    } catch (error) {
      console.error('Download error:', error);
      return { success: false, downloadId: '' };
    }
  }

  private async pollDownloadProgress(downloadId: string) {
    const pollInterval = setInterval(async () => {
      try {
        const progress = await mediaAPIService.getDownloadStatus(downloadId);

        if (!progress) {
          clearInterval(pollInterval);
          return;
        }

        // Notify listeners of progress update
        const listener = this.progressListeners.get(downloadId);
        if (listener) {
          listener(progress);
        }

        // Stop polling when download completes
        if (progress.status === 'completed' || progress.status === 'failed') {
          clearInterval(pollInterval);
          this.progressListeners.delete(downloadId);
        }
      } catch (error) {
        console.error('Failed to fetch download progress:', error);
        clearInterval(pollInterval);
      }
    }, 1000); // Poll every second
  }

  onProgress(downloadId: string, callback: (progress: DownloadProgress) => void): () => void {
    this.progressListeners.set(downloadId, callback);
    return () => this.progressListeners.delete(downloadId);
  }
}

export const realDownloaderService = new RealDownloaderService();
```

---

## PHASE 4: Update Download Store

### Current Implementation (REMOVE)

```typescript
// src/stores/downloadsStore.ts - OLD
export const useDownloadsStore = create<DownloadsStore>((set) => ({
  addDownload: (item) => {
    // FAKE: Simulate download with mock progress
    mockDownloaderService.downloadMedia(item);
    set((state) => ({
      downloads: [...state.downloads, { ...item, progress: 0 }],
    }));
  },
}));
```

### New Implementation (REPLACE WITH)

```typescript
// src/stores/downloadsStore.ts - NEW
import { realDownloaderService } from '@/services/realDownloaderService';
import { mediaAPIService } from '@/services/mediaAPIService';

export const useDownloadsStore = create<DownloadsStore>((set, get) => ({
  addDownload: async (item) => {
    try {
      // REAL: Start real download via backend
      const result = await realDownloaderService.downloadMedia({
        mediaUrl: item.mediaUrl,
        quality: item.quality,
        format: item.format,
        audioOnly: item.audioOnly,
      });

      if (!result.success) {
        throw new Error('Failed to start download');
      }

      const downloadId = result.downloadId;

      // Add to store with pending state
      set((state) => ({
        downloads: [
          ...state.downloads,
          {
            ...item,
            id: downloadId,
            progress: 0,
            status: 'queued',
          },
        ],
      }));

      // Listen for real progress updates
      realDownloaderService.onProgress(downloadId, (progress) => {
        set((state) => ({
          downloads: state.downloads.map((d) =>
            d.id === downloadId
              ? {
                  ...d,
                  progress: progress.progress,
                  status: progress.status,
                  speed: progress.speed,
                  eta: progress.eta,
                  error: progress.error,
                }
              : d
          ),
        }));
      });
    } catch (error) {
      console.error('Add download error:', error);
      // Show error to user
    }
  },

  cancelDownload: async (downloadId) => {
    try {
      // REAL: Cancel via backend API
      await mediaAPIService.cancelDownload(downloadId);

      set((state) => ({
        downloads: state.downloads.map((d) =>
          d.id === downloadId ? { ...d, status: 'cancelled' } : d
        ),
      }));
    } catch (error) {
      console.error('Cancel download error:', error);
    }
  },

  loadDownloadHistory: async () => {
    try {
      // REAL: Fetch history from backend
      const response = await apiClient.get('/download/history?limit=50');
      if (response.success && response.data) {
        set({ downloads: response.data });
      }
    } catch (error) {
      console.error('Load download history error:', error);
    }
  },
}));
```

---

## PHASE 5: Update UI Components

### Download Button (Example)

```typescript
// BEFORE: Using fake downloader
const handleDownload = () => {
  mockDownloaderService.downloadMedia({
    title: metadata.title,
    mediaUrl: url,
    quality: selectedQuality,
    format: selectedFormat,
  });
};

// AFTER: Using real downloader
const handleDownload = async () => {
  try {
    const result = await realDownloaderService.downloadMedia({
      mediaUrl: url,
      quality: selectedQuality,
      format: selectedFormat,
    });

    if (result.success) {
      useToast.getState().show({
        message: 'Download started',
        type: 'success',
      });
    }
  } catch (error) {
    useToast.getState().show({
      message: 'Failed to start download',
      type: 'error',
    });
  }
};
```

---

## PHASE 6: Update History Screen

### Before: Showing fake data

```typescript
// BEFORE
useEffect(() => {
  // Fake data from store
  setDownloads(useDownloadsStore.getState().downloads);
}, []);
```

### After: Real backend data

```typescript
// AFTER
useEffect(() => {
  loadDownloadHistory();
}, []);

const loadDownloadHistory = async () => {
  try {
    setLoading(true);
    // REAL: Fetch from backend
    const response = await apiClient.get('/download/history?limit=50');
    if (response.success && response.data) {
      setDownloads(response.data);
    }
  } catch (error) {
    console.error('Load history error:', error);
  } finally {
    setLoading(false);
  }
};
```

---

## PHASE 7: Remove Mock Code

### Files to Delete/Replace:
- `src/services/mockDownloaderService.ts` (after migration complete)
- `src/lib/mockData.ts`
- Remove all fake ETA calculations
- Remove all simulated progress logic

### Files to Keep:
- `src/services/metadataService.ts` (but call real API)
- `src/stores/downloadsStore.ts` (but with real downloads)

---

## Testing Checklist

- [ ] Google Sign-In works
- [ ] Token refresh works
- [ ] Metadata fetch returns real data
- [ ] Quality options are real
- [ ] Download starts successfully
- [ ] Progress updates received from server
- [ ] Download completes successfully
- [ ] History shows real downloads
- [ ] Cancel download works
- [ ] Error handling works
- [ ] Notifications sent correctly

---

## Deployment Checklist

- [ ] Firebase configured
- [ ] Backend API running
- [ ] Database connections tested
- [ ] Environment variables set
- [ ] SSL/TLS enabled
- [ ] Rate limiting enabled
- [ ] Logging configured
- [ ] Monitoring enabled
- [ ] Backup strategy defined
- [ ] Disaster recovery tested
