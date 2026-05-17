import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';
import mediaAPIService from '@/services/mediaAPIService';

export interface DownloadItem {
  downloadId: string;
  userId: string;
  mediaUrl: string;
  platform: string;
  title: string;
  thumbnail: string;
  quality: string;
  format: string;
  audioOnly: boolean;
  status: 'queued' | 'downloading' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  speed?: number;
  eta?: number;
  fileSize?: number;
  downloadUrl?: string;
  localUri?: string;
  localFileName?: string;
  localPath?: string;
  galleryUri?: string;
  galleryPath?: string;
  downloadUri?: string;
  downloadPath?: string;
  localSaveStatus?: 'pending' | 'saving' | 'saved' | 'failed' | 'deleted';
  localSaveError?: string;
  localSaveStartedAt?: number;
  savedAt?: number;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  retryCount: number;
}

interface DownloadsState {
  selectedFormat: string;
  selectedQuality: string;
  downloads: DownloadItem[];
  dismissedDownloadIds: string[];
  locallyDeletedDownloadIds: string[];
  
  // Actions
  setFormat: (format: string) => void;
  setQuality: (quality: string) => void;
  startDownload: (download: DownloadItem) => void;
  updateDownload: (downloadId: string, updates: Partial<DownloadItem>) => void;
  removeDownload: (downloadId: string) => void;
  markLocalFileDeleted: (downloadId: string) => void;
  isDownloadDismissed: (downloadId: string) => boolean;
  isLocalFileDeleted: (downloadId: string) => boolean;
  cancelDownload: (downloadId: string) => Promise<void>;
  getDownloads: () => DownloadItem[];
  getActiveDownloads: () => DownloadItem[];
  getCompletedDownloads: () => DownloadItem[];
  getFailedDownloads: () => DownloadItem[];
  syncFromBackend: (downloads: DownloadItem[]) => void;
}

export const useDownloadsStore = create<DownloadsState>()(
  persist(
    (set, get) => ({
      selectedFormat: 'mp4',
      selectedQuality: 'best',
      downloads: [],
      dismissedDownloadIds: [],
      locallyDeletedDownloadIds: [],

      setFormat: (format: string) => set({ selectedFormat: format }),
      
      setQuality: (quality: string) => set({ selectedQuality: quality }),

      startDownload: (download: DownloadItem) => {
        set((state) => ({
          downloads: [
            {
              ...download,
              status: download.status === 'queued' ? 'downloading' : download.status,
              localSaveStatus: download.localSaveStatus ?? 'pending',
            },
            ...state.downloads,
          ],
        }));
      },

      updateDownload: (downloadId: string, updates: Partial<DownloadItem>) => {
        set((state) => ({
          downloads: state.downloads.map((d) =>
            d.downloadId === downloadId ? { ...d, ...updates } : d
          ),
        }));
      },

      removeDownload: (downloadId: string) => {
        set((state) => ({
          downloads: state.downloads.filter((d) => d.downloadId !== downloadId),
          dismissedDownloadIds: state.dismissedDownloadIds.includes(downloadId)
            ? state.dismissedDownloadIds
            : [...state.dismissedDownloadIds, downloadId],
        }));
      },

      markLocalFileDeleted: (downloadId: string) => {
        set((state) => ({
          locallyDeletedDownloadIds: state.locallyDeletedDownloadIds.includes(downloadId)
            ? state.locallyDeletedDownloadIds
            : [...state.locallyDeletedDownloadIds, downloadId],
          downloads: state.downloads.map((download) =>
            download.downloadId === downloadId
              ? {
                  ...download,
                  localUri: undefined,
                  galleryUri: undefined,
                  downloadUri: undefined,
                  localPath: undefined,
                  galleryPath: undefined,
                  downloadPath: undefined,
                  localSaveStatus: 'deleted',
                  localSaveError: 'File was deleted from the phone.',
                  localSaveStartedAt: undefined,
                }
              : download
          ),
        }));
      },

      isDownloadDismissed: (downloadId: string) =>
        get().dismissedDownloadIds.includes(downloadId),

      isLocalFileDeleted: (downloadId: string) =>
        get().locallyDeletedDownloadIds.includes(downloadId),

      cancelDownload: async (downloadId: string) => {
        try {
          await mediaAPIService.cancelDownload(downloadId);
          get().updateDownload(downloadId, { status: 'cancelled' });
        } catch (error) {
          console.error('Failed to cancel download:', error);
        }
      },

      getDownloads: () => get().downloads,

      getActiveDownloads: () =>
        get().downloads.filter((d) => ['queued', 'downloading', 'processing'].includes(d.status)),

      getCompletedDownloads: () =>
        get().downloads.filter((d) => d.status === 'completed'),

      getFailedDownloads: () =>
        get().downloads.filter((d) => d.status === 'failed'),

      syncFromBackend: (downloads: DownloadItem[]) => {
        set((state) => {
          const localById = new Map(state.downloads.map((download) => [download.downloadId, download]));
          const dismissed = new Set(state.dismissedDownloadIds);
          const locallyDeleted = new Set(state.locallyDeletedDownloadIds);
          const merged = downloads.filter((download) => !dismissed.has(download.downloadId)).map((download) => {
            const local = localById.get(download.downloadId);
            if (!local) return download;

            return {
              ...download,
              status:
                download.status === 'queued' && local.localSaveStatus === 'pending'
                  ? 'downloading'
                  : download.status,
              localUri: locallyDeleted.has(download.downloadId) ? undefined : local.localUri,
              localFileName: local.localFileName,
              localPath: locallyDeleted.has(download.downloadId) ? undefined : local.localPath,
              galleryUri: locallyDeleted.has(download.downloadId) ? undefined : local.galleryUri,
              galleryPath: locallyDeleted.has(download.downloadId) ? undefined : local.galleryPath,
              downloadUri: locallyDeleted.has(download.downloadId) ? undefined : local.downloadUri,
              downloadPath: locallyDeleted.has(download.downloadId) ? undefined : local.downloadPath,
              localSaveStatus: locallyDeleted.has(download.downloadId) ? 'deleted' : local.localSaveStatus,
              localSaveError: locallyDeleted.has(download.downloadId)
                ? 'File was deleted from the phone.'
                : local.localSaveError,
              localSaveStartedAt: local.localSaveStartedAt,
              savedAt: local.savedAt,
            };
          });

          return { downloads: merged };
        });
      },
    }),
    {
      name: 'downloads-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
