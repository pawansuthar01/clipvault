/**
 * Media API Service
 * Handles media-related API calls to backend
 */

import { apiClient } from '@/services/apiClient';
import { toUserFacingError } from '@/utils/userFacingErrors';

export interface MediaInfo {
  id: string;
  title: string;
  description?: string;
  duration?: number;
  uploadDate?: string;
  author?: string;
  authorUrl?: string;
  viewCount?: number;
  likeCount?: number;
  thumbnail: string;
  formats?: Array<{
    id: string;
    label: string;
    format: string;
    ext: string;
    resolution?: string;
    fps?: number;
    videoCodec?: string;
    audioCodec?: string;
    bitrate?: string;
    filesize?: number;
  }>;
}

export interface QualityOption {
  id: string;
  label: string;
  resolution: string;
  fps: number;
  format: string;
  filesize?: number;
  available: boolean;
}

export interface FormatOption {
  id: string;
  name: string;
  extension: string;
  available: boolean;
}

export interface DownloadRequest {
  mediaUrl: string;
  quality: string;
  format: string;
  audioOnly?: boolean;
}

export interface DownloadResponse {
  success: boolean;
  downloadId?: string;
  download?: {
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
    fileSize?: number;
    filePath?: string;
    error?: string;
    createdAt: number;
    startedAt?: number;
    completedAt?: number;
    retryCount: number;
  };
  error?: string;
}

export interface DownloadProgress {
  downloadId: string;
  status: 'queued' | 'downloading' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  speed?: number;
  eta?: number;
  fileSize?: number;
  error?: string;
  title?: string;
  thumbnail?: string;
  mediaUrl?: string;
  platform?: string;
  quality?: string;
  format?: string;
  audioOnly?: boolean;
  downloadUrl?: string;
  createdAt?: number;
  startedAt?: number;
  completedAt?: number;
  retryCount?: number;
}

/**
 * Media API Service
 */
class MediaAPIService {
  /**
   * Fetch media information from URL
   */
  async fetchMediaInfo(url: string): Promise<MediaInfo | null> {
    try {
      const response = await apiClient.get<MediaInfo>(`/media/info?url=${encodeURIComponent(url)}`);

      if (response.success && response.data) {
        return response.data;
      }

      console.error('Failed to fetch media info:', response.error);
      throw new Error(toUserFacingError(response.error, 'Backend did not return media metadata.'));
    } catch (error) {
      console.error('Fetch media info error:', error);
      throw new Error(toUserFacingError(error, 'Failed to fetch media information.'));
    }
  }

  async getMediaInfo(url: string): Promise<MediaInfo | null> {
    return this.fetchMediaInfo(url);
  }

  /**
   * Get available quality options for media
   */
  async getQualityOptions(mediaUrl: string): Promise<QualityOption[]> {
    try {
      const response = await apiClient.get<QualityOption[]>(
        `/media/qualities?url=${encodeURIComponent(mediaUrl)}`
      );

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(toUserFacingError(response.error, 'Backend did not return quality options.'));
    } catch (error) {
      console.error('Get quality options error:', error);
      throw new Error(toUserFacingError(error, 'Failed to load quality options.'));
    }
  }

  /**
   * Get available format options for media
   */
  async getFormatOptions(mediaUrl: string): Promise<string[]> {
    try {
      const response = await apiClient.get<string[]>(
        `/media/formats?url=${encodeURIComponent(mediaUrl)}`
      );

      if (response.success && response.data) {
        return response.data;
      }

      return [];
    } catch (error) {
      console.error('Get format options error:', error);
      return [];
    }
  }

  /**
   * Start a download
   */
  async startDownload(request: DownloadRequest): Promise<DownloadResponse | null> {
    try {
      const response = await apiClient.post<any>('/downloads/start', request);

      if (response.success) {
        const payload = response.data || response;
        const nestedPayload = payload?.data || payload;
        const download = nestedPayload?.download || payload?.download;
        const downloadId = download?.downloadId || nestedPayload?.downloadId || payload?.downloadId;

        if (download) {
          return {
            success: true,
            downloadId,
            download,
          };
        }

        if (downloadId) {
          const status = await this.getDownloadStatus(downloadId);
          if (status) {
            return {
              success: true,
              downloadId,
              download: this.toDownloadResponseItem(status, request),
            };
          }
        }

        return {
          success: false,
          error: nestedPayload?.error || payload?.error || 'Backend did not return the created download record.',
        };
      }

      console.error('Failed to start download:', response.error);
      return {
        success: false,
        error: response.error || 'Failed to start download.',
      };
    } catch (error) {
      console.error('Start download error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start download.',
      };
    }
  }

  /**
   * Get download status
   */
  async getDownloadStatus(downloadId: string): Promise<DownloadProgress | null> {
    try {
      const response = await apiClient.get<DownloadProgress>(`/downloads/${downloadId}`);

      if (response.success && response.data) {
        return response.data;
      }

      return null;
    } catch (error) {
      console.error('Get download status error:', error);
      return null;
    }
  }

  /**
   * Cancel a download
   */
  async cancelDownload(downloadId: string): Promise<boolean> {
    try {
      const response = await apiClient.post(`/downloads/${downloadId}/cancel`);
      return response.success;
    } catch (error) {
      console.error('Cancel download error:', error);
      return false;
    }
  }

  /**
   * Get download history
   */
  async getDownloadHistory(limit: number = 50): Promise<any[]> {
    try {
      const response = await apiClient.get<any[]>(`/downloads?limit=${limit}`);

      if (response.success && response.data) {
        return response.data;
      }

      return [];
    } catch (error) {
      console.error('Get download history error:', error);
      return [];
    }
  }

  async getDownloads(offset: number = 0, limit: number = 50): Promise<any[]> {
    return this.getDownloadHistory(limit);
  }

  private toDownloadResponseItem(
    status: DownloadProgress,
    request: DownloadRequest
  ): NonNullable<DownloadResponse['download']> {
    return {
      downloadId: status.downloadId,
      userId: '',
      mediaUrl: status.mediaUrl || request.mediaUrl,
      platform: status.platform || 'unknown',
      title: status.title || 'Download',
      thumbnail: status.thumbnail || '',
      quality: status.quality || request.quality,
      format: status.format || request.format,
      audioOnly: status.audioOnly ?? request.audioOnly ?? false,
      status: status.status,
      progress: status.progress,
      fileSize: status.fileSize,
      error: status.error,
      createdAt: status.createdAt || Date.now(),
      startedAt: status.startedAt,
      completedAt: status.completedAt,
      retryCount: status.retryCount || 0,
    };
  }
  /**
   * Get a fresh direct CDN stream URL for a completed download.
   * Handles YouTube CDN URL expiry — call this instead of using the stored downloadUrl
   * for history/app-restart downloads.
   *
   * Returns null on failure (caller should show an error).
   */
  async getFreshStreamUrl(downloadId: string): Promise<string | null> {
    try {
      const response = await apiClient.post<{ streamUrl: string }>(`/downloads/${downloadId}/stream-url`);
      if (response.success && response.data?.streamUrl) {
        return response.data.streamUrl;
      }
      console.warn(`[getFreshStreamUrl] No URL in response for ${downloadId}`);
      return null;
    } catch (error) {
      console.error('[getFreshStreamUrl] Failed:', error);
      return null;
    }
  }
}

export const mediaAPIService = new MediaAPIService();

export default mediaAPIService;
