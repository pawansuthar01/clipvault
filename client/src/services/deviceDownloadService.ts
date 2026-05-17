/**
 * Device Download Service
 *
 * Direct-to-device download flow:
 *   1. Android (primary): GallerySave.saveRemoteFile → Android DownloadManager → Downloads/ClipVault/
 *   2. Android (fallback): expo FileSystem.downloadAsync → GallerySave.saveFile → Downloads/ClipVault/
 *   3. Web: browser anchor download
 *
 * Supports: YouTube, Instagram, TikTok, Twitter/X, Facebook (any platform yt-dlp supports)
 */

import { NativeModules, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import type { DownloadItem } from '@/stores/downloadsStore';
import { fileUtils } from '@/utils/fileUtils';

export type DeviceSaveResult = {
  localUri: string;
  localFileName: string;
  localPath?: string;
  galleryUri?: string;
  galleryPath?: string;
  downloadUri?: string;
  downloadPath?: string;
  savedAt: number;
};

type DownloadLike = Pick<
  DownloadItem,
  'downloadId' | 'title' | 'format' | 'audioOnly' | 'downloadUrl'
>;

type GallerySaveResult = {
  galleryUri: string;
  downloadUri?: string;
  album: string;
  fileName: string;
  mimeType: string;
  downloadPath?: string;
  path: string;
};

type GallerySaveModule = {
  saveFile(localUri: string, fileName: string, mimeType: string): Promise<GallerySaveResult>;
  saveRemoteFile?: (downloadUrl: string, fileName: string, mimeType: string) => Promise<GallerySaveResult>;
  fileExists(uri: string): Promise<boolean>;
};

const GallerySave = NativeModules.GallerySave as GallerySaveModule | undefined;

// Android DownloadManager timeout: 60 min for large files
const REMOTE_DOWNLOAD_TIMEOUT_MS = 60 * 60 * 1000;
// Expo FileSystem fallback timeout: 30 min
const LOCAL_DOWNLOAD_TIMEOUT_MS = 30 * 60 * 1000;
// Move-to-gallery timeout: 3 min
const LOCAL_COPY_TIMEOUT_MS = 3 * 60 * 1000;

/**
 * Save a completed download to the device.
 *
 * With the direct-to-device architecture, `download.downloadUrl` is the CDN URL.
 * We attempt:
 *   1. Android DownloadManager (fastest, background-capable)
 *   2. expo FileSystem + GallerySave (fallback for platforms that need custom headers)
 */
export async function saveDownloadToDevice(download: DownloadLike): Promise<DeviceSaveResult> {
  if (!download.downloadUrl) {
    throw new Error('No download URL available. The download link may have expired.');
  }

  const fileName = buildLocalFileName(download);
  const mimeType = resolveMimeType(download);

  // --- Web ---
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = download.downloadUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return {
      localUri: download.downloadUrl,
      localFileName: fileName,
      localPath: 'Browser downloads',
      savedAt: Date.now(),
    };
  }

  // --- Android: primary path — Android DownloadManager (direct CDN → device) ---
  if (Platform.OS === 'android' && GallerySave?.saveRemoteFile) {
    try {
      const galleryResult = await withTimeout(
        GallerySave.saveRemoteFile(download.downloadUrl, fileName, mimeType),
        REMOTE_DOWNLOAD_TIMEOUT_MS,
        'Download timed out. Please check your network and try again.'
      );

      return toDeviceSaveResult(galleryResult, fileName);
    } catch (primaryError) {
      // If DownloadManager fails (e.g. headers required, or URL issue), fall through to expo FileSystem
      const errorMsg = primaryError instanceof Error ? primaryError.message : String(primaryError);
      console.warn(`[DeviceDownload] DownloadManager failed (${errorMsg}), falling back to expo FileSystem`);
    }
  }

  // --- Android/iOS fallback: expo FileSystem download → GallerySave.saveFile ---
  if (!GallerySave) {
    throw new Error('Downloads module unavailable. Please reinstall the app.');
  }

  const tempRoot = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!tempRoot) {
    throw new Error('Local storage unavailable on this device.');
  }

  const downloadDirectory = `${tempRoot}ClipVaultDownloads/`;
  await FileSystem.makeDirectoryAsync(downloadDirectory, { intermediates: true }).catch(() => {});

  const destination = `${downloadDirectory}${fileName}`;
  let downloadResult: FileSystem.FileSystemDownloadResult;

  try {
    downloadResult = await withTimeout(
      FileSystem.downloadAsync(download.downloadUrl, destination),
      LOCAL_DOWNLOAD_TIMEOUT_MS,
      'Download timed out. Please check your network connection and try again.'
    );
  } catch (error) {
    await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});
    throw error;
  }

  if (downloadResult.status < 200 || downloadResult.status >= 300) {
    await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});

    if (downloadResult.status === 403 || downloadResult.status === 410) {
      throw new Error('Download link expired. Please start a new download.');
    }

    throw new Error(`Download failed (HTTP ${downloadResult.status}). Please try again.`);
  }

  // Move from temp cache to public Downloads/ClipVault
  try {
    const galleryResult = await withTimeout(
      GallerySave.saveFile(downloadResult.uri, fileName, mimeType),
      LOCAL_COPY_TIMEOUT_MS,
      'Failed to move file to Downloads folder. Please try again.'
    );
    await FileSystem.deleteAsync(downloadResult.uri, { idempotent: true }).catch(() => {});

    return toDeviceSaveResult(galleryResult, fileName);
  } catch (moveError) {
    await FileSystem.deleteAsync(downloadResult.uri, { idempotent: true }).catch(() => {});
    throw moveError;
  }
}

/**
 * Check whether a previously saved file still exists on the device.
 */
export async function isSavedFileAvailable(
  download: Pick<DownloadItem, 'localUri' | 'downloadUri' | 'galleryUri'>
): Promise<boolean> {
  const uri = download.downloadUri || download.galleryUri || download.localUri;
  if (!uri) return false;

  if (Platform.OS === 'web') return true;

  if (Platform.OS === 'android' && GallerySave?.fileExists) {
    return GallerySave.fileExists(uri);
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toDeviceSaveResult(galleryResult: GallerySaveResult, fallbackFileName: string): DeviceSaveResult {
  return {
    localUri: galleryResult.downloadUri || galleryResult.galleryUri,
    localFileName: galleryResult.fileName || fallbackFileName,
    localPath: galleryResult.downloadPath || galleryResult.path,
    galleryUri: galleryResult.galleryUri,
    galleryPath: galleryResult.path,
    downloadUri: galleryResult.downloadUri || galleryResult.galleryUri,
    downloadPath: galleryResult.downloadPath || galleryResult.path,
    savedAt: Date.now(),
  };
}

function buildLocalFileName(download: DownloadLike): string {
  const extension = resolveExtension(download);
  const baseTitle =
    fileUtils.sanitizeFilename(download.title || 'clipvault-download') || 'clipvault-download';
  const compactTitle = baseTitle.substring(0, 80);
  return `${compactTitle}_${download.downloadId.slice(0, 8)}.${extension}`;
}

function resolveExtension(download: DownloadLike): string {
  const normalized = (download.format || '').replace(/^\./, '').toLowerCase();
  if (normalized) return normalized;
  return download.audioOnly ? 'mp3' : 'mp4';
}

function resolveMimeType(download: DownloadLike): string {
  const extension = resolveExtension(download);

  if (download.audioOnly) {
    if (extension === 'm4a' || extension === 'mp4') return 'audio/mp4';
    if (extension === 'webm') return 'audio/webm';
    if (extension === 'wav') return 'audio/wav';
    return 'audio/mpeg';
  }

  if (extension === 'webm') return 'video/webm';
  if (extension === 'mkv') return 'video/x-matroska';
  if (extension === 'mov') return 'video/quicktime';
  return 'video/mp4';
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timeout = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]).finally(() => {
    if (timeout) clearTimeout(timeout);
  });
}
