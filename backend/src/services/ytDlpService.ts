/**
 * yt-dlp Service - Media metadata extraction and quality parsing
 */

import { execFile } from 'child_process';
import { promisify } from 'util';
import { logger } from '@/utils/logger';
import { getEnv } from '@/config/env';
import { getYtDlpPublicError, getYtDlpRuntimeArgs } from '@/services/ytDlpRuntime';

const execFileAsync = promisify(execFile);

export interface MediaInfo {
  id: string;
  title: string;
  description: string;
  duration: number;
  uploadDate: string;
  author: string;
  authorUrl: string;
  viewCount: number;
  likeCount?: number;
  thumbnail: string;
  formats: FormatInfo[];
}

export interface FormatInfo {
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
  acodec: string;
  vcodec: string;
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

class YtDlpService {
  private ytDlpPath: string;

  constructor() {
    this.ytDlpPath = getEnv().ytDlpPath;
  }

  /**
   * Check if yt-dlp is installed
   */
  async isInstalled(): Promise<boolean> {
    try {
      await execFileAsync(this.ytDlpPath, ['--version'], { timeout: 10000 });
      return true;
    } catch (error) {
      logger.error('yt-dlp not found:', error);
      return false;
    }
  }

  /**
   * Extract media metadata from URL
   */
  async getMediaInfo(url: string): Promise<MediaInfo> {
    try {
      const { stdout } = await execFileAsync(
        this.ytDlpPath,
        [
          '--dump-json',
          '--no-playlist',
          '--socket-timeout',
          '30',
          ...getYtDlpRuntimeArgs(),
          url,
        ],
        {
          encoding: 'utf-8',
          maxBuffer: 50 * 1024 * 1024,
          timeout: 60000,
        }
      );

      const data = JSON.parse(stdout);

      return {
        id: data.id,
        title: data.title,
        description: data.description || '',
        duration: data.duration || 0,
        uploadDate: data.upload_date || '',
        author: data.uploader || '',
        authorUrl: data.uploader_url || '',
        viewCount: data.view_count || 0,
        likeCount: data.like_count,
        thumbnail: data.thumbnail || '',
        formats: this.parseFormats(data.formats || []),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to get media info: ${message}`);
      throw new Error(getYtDlpPublicError(error, url));
    }
  }

  /**
   * Parse formats from yt-dlp output
   */
  private parseFormats(formats: any[]): FormatInfo[] {
    return formats
      .filter((format) => format?.format_id && format?.ext)
      .map((format) => ({
        id: String(format.format_id),
        label: format.format || format.format_note || format.ext,
        format: format.format || format.ext,
        ext: format.ext,
        resolution: this.normalizeResolution(format),
        fps: format.fps,
        videoCodec: format.vcodec,
        audioCodec: format.acodec,
        bitrate: format.tbr ? `${format.tbr}kbps` : undefined,
        filesize: format.filesize || format.filesize_approx,
        acodec: format.acodec,
        vcodec: format.vcodec,
      }));
  }

  /**
   * Get best quality options for media
   */
  async getQualityOptions(url: string): Promise<QualityOption[]> {
    try {
      const mediaInfo = await this.getMediaInfo(url);
      return this.getQualityOptionsFromMediaInfo(mediaInfo);
    } catch (error) {
      logger.error('Failed to get quality options:', error);
      return [];
    }
  }

  getQualityOptionsFromMediaInfo(mediaInfo: MediaInfo): QualityOption[] {
    const qualities = new Map<string, QualityOption>();

    mediaInfo.formats.forEach((format) => {
      const resolution = format.vcodec === 'none' ? 'audio' : format.resolution || 'unknown';
      if (resolution === 'unknown') return;
      const key = resolution;

      if (!qualities.has(key)) {
        qualities.set(key, {
          id: format.id,
          label: resolution === 'audio' ? 'Audio Only' : resolution,
          resolution: resolution,
          fps: format.fps || 0,
          format: format.ext,
          filesize: format.filesize,
          available: true,
        });
      }
    });

    return Array.from(qualities.values()).sort((a, b) => {
      if (a.resolution === 'audio') return 1;
      if (b.resolution === 'audio') return -1;
      const aRes = parseInt(a.resolution, 10);
      const bRes = parseInt(b.resolution, 10);
      return bRes - aRes;
    });
  }

  /**
   * Get format options for download
   */
  async getFormatOptions(url: string): Promise<string[]> {
    try {
      const mediaInfo = await this.getMediaInfo(url);
      return this.getFormatOptionsFromMediaInfo(mediaInfo);
    } catch (error) {
      logger.error('Failed to get format options:', error);
      return ['mp4', 'mp3'];
    }
  }

  getFormatOptionsFromMediaInfo(mediaInfo: MediaInfo): string[] {
    const formats = new Set<string>();
    const allowedFormats = new Set(['mp4', 'webm', 'mkv', 'mp3', 'm4a', 'aac', 'wav', 'flac']);

    mediaInfo.formats.forEach((format) => {
      if (format.ext && allowedFormats.has(format.ext)) {
        formats.add(format.ext);
      }
    });

    return Array.from(formats);
  }

  /**
   * Get download URL for format
   */
  async getDownloadUrl(url: string, formatId: string): Promise<string> {
    try {
      const { stdout } = await execFileAsync(
        this.ytDlpPath,
        ['-f', formatId, ...getYtDlpRuntimeArgs(), '-g', url],
        {
          encoding: 'utf-8',
          timeout: 60000,
        }
      );

      return stdout.trim();
    } catch (error) {
      logger.error('Failed to get download URL:', error);
      throw new Error(getYtDlpPublicError(error, url));
    }
  }

  /**
   * Get a FRESH direct CDN stream URL using quality string (e.g. "720p", "1080p").
   * Used by the /stream-url endpoint to refresh expired CDN URLs for completed downloads.
   */
  async getFreshStreamUrl(mediaUrl: string, quality: string, audioOnly: boolean): Promise<string> {
    const formatSelector = this.buildFormatSelector(mediaUrl, quality, audioOnly);

    try {
      const { stdout } = await execFileAsync(
        this.ytDlpPath,
        ['--no-playlist', '--socket-timeout', '30', ...getYtDlpRuntimeArgs(), '-f', formatSelector, '--no-warnings', '-g', mediaUrl],
        {
          encoding: 'utf-8',
          timeout: 90_000,
          maxBuffer: 5 * 1024 * 1024,
        }
      );

      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) {
        throw new Error('yt-dlp returned no direct URL');
      }

      return lines[0].trim();
    } catch (error) {
      logger.error('Failed to get fresh stream URL:', error);
      throw new Error(getYtDlpPublicError(error, mediaUrl));
    }
  }

  /**
   * Build yt-dlp format selector string (shared with worker logic)
   */
  private buildFormatSelector(mediaUrl: string, quality: string, audioOnly: boolean): string {
    if (audioOnly) return 'bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio/best';

    const isYouTube = mediaUrl.includes('youtube.com') || mediaUrl.includes('youtu.be');
    const heightMatch = quality.match(/(\d{3,4})/);

    if (heightMatch) {
      const height = Math.min(parseInt(heightMatch[1], 10), isYouTube ? 720 : 9999);
      return `best[height<=${height}][ext=mp4]/best[height<=${height}]/best[ext=mp4]/best`;
    }

    return isYouTube
      ? 'best[ext=mp4][height<=720]/best[ext=mp4]/best[height<=720]/best'
      : 'best[ext=mp4]/best';
  }

  /**
   * Get thumbnail
   */
  async getThumbnail(url: string): Promise<string> {
    try {
      const { stdout } = await execFileAsync(
        this.ytDlpPath,
        ['--dump-json', '--no-playlist', ...getYtDlpRuntimeArgs(), url],
        {
          encoding: 'utf-8',
          timeout: 60000,
        }
      );
      const data = JSON.parse(stdout);

      return data.thumbnail || '';
    } catch (error) {
      logger.error('Failed to get thumbnail:', error);
      return '';
    }
  }

  private normalizeResolution(format: any): string | undefined {
    if (format.height) return `${format.height}p`;
    if (format.resolution && format.resolution !== 'audio only') return String(format.resolution);
    if (format.vcodec === 'none') return 'audio';
    return undefined;
  }
}

export const ytDlpService = new YtDlpService();

export default ytDlpService;
