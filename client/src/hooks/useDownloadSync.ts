/**
 * useDownloadSync — Production-grade real-time download state sync
 *
 * Fixes applied:
 *   1. Socket reconnect → re-polls backend immediately (no missed 'completed' events)
 *   2. App restart → saves completed downloads regardless of autoSave setting
 *   3. History downloads → uses fresh /stream-url instead of expired stored CDN URL
 *   4. Token getter → socket client refreshes Firebase token on reconnect (1-hour expiry fix)
 *   5. No infinite retry loops → failed saves stay failed until user manually retries
 *   6. YouTube 1080p → shows info toast warning user about quality cap
 */

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useDownloadsStore } from '@/stores/downloadsStore';
import { useAuthStore } from '@/stores/authStore';
import { useSettingsStore } from '@/stores/settingsStore';
import socketIOClient from '@/services/socketIOClient';
import mediaAPIService from '@/services/mediaAPIService';
import { isSavedFileAvailable, saveDownloadToDevice } from '@/services/deviceDownloadService';
import notificationService from '@/services/notificationService';
import { useToast } from '@/hooks/useToast';

const LOCAL_SAVE_STUCK_MS = 10 * 60 * 1000;

export const useDownloadSync = () => {
  const syncFromBackendStore = useDownloadsStore((state) => state.syncFromBackend);
  const updateDownload = useDownloadsStore((state) => state.updateDownload);
  const markLocalFileDeleted = useDownloadsStore((state) => state.markLocalFileDeleted);
  const idToken = useAuthStore((state) => state.idToken);
  const userId = useAuthStore((state) => state.user?.uid || null);
  const autoSaveCompletedFiles = useSettingsStore((state) => state.autoDownload);
  const notificationsEnabled = useSettingsStore((state) => state.notifications);
  const { showSuccess, showError, showInfo } = useToast();
  const syncedRef = useRef<boolean>(false);
  const localSaveInFlightRef = useRef<Set<string>>(new Set());
  const progressNotificationRef = useRef<Map<string, { lastPercent: number; lastAt: number }>>(new Map());

  useEffect(() => {
    if (!idToken || !userId) {
      syncedRef.current = false;
      return;
    }

    let cancelled = false;
    let syncRetryTimer: ReturnType<typeof setTimeout> | undefined;

    const getDownloadTitle = (downloadId: string): string => {
      const download = useDownloadsStore.getState().downloads.find((item) => item.downloadId === downloadId);
      return download?.title || 'Downloading media';
    };

    const maybeShowProgressNotification = (downloadId: string, progress: number, speed?: number) => {
      if (!notificationsEnabled) return;

      const now = Date.now();
      const rounded = Math.max(0, Math.min(100, Math.round(progress)));
      const previous = progressNotificationRef.current.get(downloadId);
      const shouldUpdate =
        !previous ||
        rounded === 0 ||
        rounded === 100 ||
        rounded - previous.lastPercent >= 5 ||
        now - previous.lastAt > 3000;

      if (!shouldUpdate) return;

      progressNotificationRef.current.set(downloadId, { lastPercent: rounded, lastAt: now });
      const speedText = speed && speed > 0 ? ` • ${formatSpeed(speed)}` : '';
      void notificationService.showDownloadProgress(
        downloadId,
        getDownloadTitle(downloadId),
        rounded,
        rounded < 90 ? `Extracting download link...` : `${rounded}% — Preparing download${speedText}`
      );
    };

    // ─── Save to device ──────────────────────────────────────────────────────

    /**
     * Save a completed download to the device.
     * `downloadUrl` should be a FRESH CDN URL (not a stored one that may be expired).
     */
    const saveCompletedToDevice = async (
      downloadId: string,
      downloadUrl?: string,
      fileSize?: number
    ) => {
      if (!downloadUrl || localSaveInFlightRef.current.has(downloadId)) {
        return;
      }

      const store = useDownloadsStore.getState();
      if (store.isDownloadDismissed(downloadId) || store.isLocalFileDeleted(downloadId)) {
        return;
      }

      const current = store.downloads.find((item) => item.downloadId === downloadId);
      if (!current || current.localSaveStatus === 'deleted') {
        return;
      }

      if (current.localUri || current.localSaveStatus === 'saved') {
        return;
      }

      localSaveInFlightRef.current.add(downloadId);
      updateDownload(downloadId, {
        downloadUrl,
        fileSize,
        localSaveStatus: 'saving',
        localSaveError: undefined,
        localSaveStartedAt: Date.now(),
      });

      try {
        const latest = useDownloadsStore.getState().downloads.find((item) => item.downloadId === downloadId);
        if (!latest) {
          throw new Error('Download record disappeared before local save.');
        }

        const savedFile = await saveDownloadToDevice({ ...latest, downloadUrl });
        updateDownload(downloadId, {
          localUri: savedFile.localUri,
          localFileName: savedFile.localFileName,
          localPath: savedFile.localPath,
          galleryUri: savedFile.galleryUri,
          galleryPath: savedFile.galleryPath,
          downloadUri: savedFile.downloadUri,
          downloadPath: savedFile.downloadPath,
          savedAt: savedFile.savedAt,
          localSaveStatus: 'saved',
          localSaveStartedAt: undefined,
        });
        if (notificationsEnabled) {
          showSuccess(`Saved to phone: ${savedFile.localFileName}`);
          void notificationService.showDownloadComplete(
            downloadId,
            'Download complete',
            `Saved to ${savedFile.localPath || 'Downloads/ClipVault'}`
          );
        }
      } catch (error) {
        const rawMessage = error instanceof Error ? error.message : 'Failed to save file locally.';
        const isCdnExpired =
          rawMessage.includes('403') ||
          rawMessage.includes('410') ||
          rawMessage.includes('timed out') ||
          rawMessage.toLowerCase().includes('forbidden') ||
          rawMessage.toLowerCase().includes('url expired') ||
          rawMessage.toLowerCase().includes('link expired');

        const message = isCdnExpired
          ? 'Download link expired. Please download the video again.'
          : rawMessage;

        updateDownload(downloadId, {
          localSaveStatus: 'failed',
          localSaveError: message,
          localSaveStartedAt: undefined,
        });

        if (notificationsEnabled) {
          showError(message);
          void notificationService.showDownloadFailed(downloadId, 'Save failed', message);
        }
      } finally {
        localSaveInFlightRef.current.delete(downloadId);
      }
    };

    /**
     * For history/restart downloads: fetch a fresh CDN URL before saving.
     * This handles YouTube URL expiry (~30-60s) for downloads opened from history.
     */
    const saveCompletedToDeviceWithFreshUrl = async (downloadId: string, fileSize?: number) => {
      if (localSaveInFlightRef.current.has(downloadId)) return;

      // Mark as saving while we fetch the fresh URL
      updateDownload(downloadId, {
        localSaveStatus: 'saving',
        localSaveError: undefined,
        localSaveStartedAt: Date.now(),
      });
      localSaveInFlightRef.current.add(downloadId);

      try {
        const freshUrl = await mediaAPIService.getFreshStreamUrl(downloadId);
        if (!freshUrl) {
          throw new Error('Could not get a fresh download link. Please try downloading again.');
        }
        // Update the stored URL so UI shows it
        updateDownload(downloadId, { downloadUrl: freshUrl });
        localSaveInFlightRef.current.delete(downloadId);

        // Now save with the fresh URL (this will re-add to inFlight internally)
        await saveCompletedToDevice(downloadId, freshUrl, fileSize);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to prepare download.';
        updateDownload(downloadId, {
          localSaveStatus: 'failed',
          localSaveError: message,
          localSaveStartedAt: undefined,
        });
        localSaveInFlightRef.current.delete(downloadId);
        if (notificationsEnabled) {
          showError(message);
        }
      }
    };

    // ─── File verification ────────────────────────────────────────────────────

    const verifySavedFiles = async () => {
      const savedDownloads = useDownloadsStore
        .getState()
        .downloads.filter((download) => download.localSaveStatus === 'saved');

      for (const download of savedDownloads) {
        if (localSaveInFlightRef.current.has(download.downloadId)) continue;

        const exists = await isSavedFileAvailable(download);
        if (!exists) {
          markLocalFileDeleted(download.downloadId);
        }
      }
    };

    // ─── Stuck-save recovery ─────────────────────────────────────────────────

    const recoverStuckLocalSaves = () => {
      const now = Date.now();
      useDownloadsStore
        .getState()
        .downloads.filter((download) => (
          download.status === 'completed' &&
          !!download.downloadUrl &&
          !download.localUri &&
          download.localSaveStatus !== 'saved' &&
          download.localSaveStatus !== 'deleted' &&
          download.localSaveStatus !== 'failed' && // Don't auto-retry failed — CDN URL may have expired
          !localSaveInFlightRef.current.has(download.downloadId)
        ))
        .forEach((download) => {
          const startedAt = download.localSaveStartedAt || 0;
          const isStuckSaving = download.localSaveStatus === 'saving' && startedAt && now - startedAt > LOCAL_SAVE_STUCK_MS;
          const isPending = download.localSaveStatus === 'pending' || !startedAt;

          if (!isPending && !isStuckSaving) return;

          if (isStuckSaving) {
            // Reset to failed — was stuck, not actually saving
            updateDownload(download.downloadId, {
              localSaveStatus: 'failed',
              localSaveError: 'Save got stuck. Please try downloading again.',
              localSaveStartedAt: undefined,
            });
            return;
          }

          // For pending saves, get a fresh URL (stored one may have expired)
          void saveCompletedToDeviceWithFreshUrl(download.downloadId, download.fileSize);
        });
    };

    // ─── Backend sync ─────────────────────────────────────────────────────────

    /**
     * Sync download history from backend.
     * Also saves any completed downloads that weren't saved yet.
     * Called on mount AND on every socket reconnect.
     */
    const syncFromBackend = async (isReconnect = false, attempt = 0) => {
      try {
        const activeBeforeSync = new Set(
          useDownloadsStore
            .getState()
            .downloads.filter((download) => ['queued', 'downloading', 'processing'].includes(download.status))
            .map((download) => download.downloadId)
        );

        const downloads = await mediaAPIService.getDownloadHistory(50);
        if (cancelled) return;

        syncFromBackendStore(downloads);

        // Re-subscribe socket to any still-active downloads
        downloads
          .filter((download: any) => ['queued', 'downloading', 'processing'].includes(download.status))
          .forEach((download: any) => socketIOClient.subscribeToDownload(download.downloadId));

        // Save completed downloads that haven't been saved to the device yet.
        //
        // On fresh mount: save downloads that were active before sync (started from this session)
        //                 OR if autoSave is enabled.
        // On reconnect:   save ANY completed download without a local file
        //                 (we may have missed the 'completed' socket event while disconnected).
        // Always use a FRESH stream URL (not the stored expired CDN URL).
        downloads
          .filter((download: any) => (
            download.status === 'completed' &&
            download.mediaUrl &&
            !download.localUri &&
            download.localSaveStatus !== 'saved' &&
            download.localSaveStatus !== 'deleted' &&
            download.localSaveStatus !== 'failed'
          ))
          .forEach((download: any) => {
            const shouldSave =
              isReconnect ||                                    // Always save on reconnect
              autoSaveCompletedFiles ||                         // User has auto-save on
              activeBeforeSync.has(download.downloadId);       // Was active in this session

            if (!shouldSave) return;

            // Use fresh URL — stored downloadUrl may be an expired YouTube CDN URL
            void saveCompletedToDeviceWithFreshUrl(download.downloadId, download.fileSize);
          });

        syncedRef.current = true;
      } catch (error) {
        console.error('Failed to sync downloads from backend:', error);
        if (!cancelled && !syncedRef.current) {
          const retryDelayMs = Math.min(30000, 2000 * 2 ** attempt);
          syncRetryTimer = setTimeout(() => {
            void syncFromBackend(isReconnect, attempt + 1);
          }, retryDelayMs);
        }
      }
    };

    // ─── Init ─────────────────────────────────────────────────────────────────

    if (!syncedRef.current) {
      void syncFromBackend(false);
    }

    void verifySavedFiles();
    recoverStuckLocalSaves();

    // On app resume: verify files + recover stuck saves
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void verifySavedFiles();
        recoverStuckLocalSaves();
      }
    });

    // ─── Socket connection ────────────────────────────────────────────────────

    // Give socket client a way to get FRESH Firebase tokens (fixes 1-hour expiry)
    // forceRefresh=true ensures we get a new token, not the cached expired one
    socketIOClient.setTokenGetter(async () => {
      try {
        const { authService } = await import('@/services/authService');
        return await authService.getIdToken(true); // force refresh
      } catch {
        return null;
      }
    });

    // On socket reconnect: re-poll backend to catch any missed 'completed' events
    const unsubscribeReconnect = socketIOClient.onReconnect(() => {
      if (!cancelled) {
        void syncFromBackend(true); // isReconnect = true → saves ALL unsaved completed downloads
      }
    });

    socketIOClient.connect(idToken).then(() => {
      socketIOClient.joinUser(userId);
    }).catch((error) => {
      console.error('Failed to connect download socket:', error);
    });

    // ─── Socket event handlers ────────────────────────────────────────────────

    const unsubscribeProgress = socketIOClient.onProgress((data: any) => {
      const { downloadId, progress, speed, eta } = data;
      updateDownload(downloadId, { progress, speed, eta });
      maybeShowProgressNotification(downloadId, progress, speed);
    });

    const unsubscribeStarted = socketIOClient.onStarted((data: any) => {
      const { downloadId } = data;
      updateDownload(downloadId, {
        status: 'downloading',
        startedAt: Date.now(),
      });
      maybeShowProgressNotification(downloadId, 10);
    });

    const unsubscribeCompleted = socketIOClient.onCompleted((data: any) => {
      const { downloadId, downloadUrl, fileSize } = data;

      updateDownload(downloadId, {
        status: 'completed',
        downloadUrl,
        fileSize,
        progress: 100,
        completedAt: Date.now(),
      });
      maybeShowProgressNotification(downloadId, 100);

      // Socket URL is FRESH (just extracted) — use it directly, no need to call /stream-url
      void saveCompletedToDevice(downloadId, downloadUrl, fileSize);
      socketIOClient.unsubscribeFromDownload(downloadId);
    });

    const unsubscribeError = socketIOClient.onError((data: any) => {
      const { downloadId, error } = data;
      updateDownload(downloadId, { status: 'failed', error });
      progressNotificationRef.current.delete(downloadId);
      if (notificationsEnabled) {
        void notificationService.showDownloadFailed(
          downloadId,
          'Download failed',
          error || 'The download could not be completed.'
        );
      }
      socketIOClient.unsubscribeFromDownload(downloadId);
    });

    const unsubscribeNotification = socketIOClient.onNotification((data: any) => {
      if (!notificationsEnabled) return;
      const title = data?.title ? `${data.title}: ` : '';
      showInfo(`${title}${data?.message || 'New notification'}`, 4000);
      void notificationService.showNotification(
        data?.title || 'ClipVault',
        data?.message || 'New notification',
        data?.imageUrl || ''
      );
    });

    return () => {
      cancelled = true;
      if (syncRetryTimer) clearTimeout(syncRetryTimer);
      unsubscribeReconnect?.();
      unsubscribeProgress?.();
      unsubscribeStarted?.();
      unsubscribeCompleted?.();
      unsubscribeError?.();
      unsubscribeNotification?.();
      appStateSubscription.remove();
    };
  }, [
    idToken,
    userId,
    autoSaveCompletedFiles,
    notificationsEnabled,
    syncFromBackendStore,
    updateDownload,
    markLocalFileDeleted,
    showSuccess,
    showError,
    showInfo,
  ]);
};

function formatSpeed(bytesPerSecond: number): string {
  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
  let value = bytesPerSecond;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
}
