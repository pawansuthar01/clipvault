/**
 * Download Service - Orchestrates the download process
 */

import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/utils/logger';
import { getDownloadQueue } from '@/queue/downloadQueue';
import { getEnv } from '@/config/env';
import ytDlpService from '@/services/ytDlpService';
import { getDownloadsCollection } from '@/config/mongo';
import { mediaCacheService } from '@/services/mediaCacheService';

export interface DownloadRequest {
  userId: string;
  mediaUrl: string;
  quality: string;
  format: string;
  audioOnly?: boolean;
}

export interface DownloadRecord {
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
  fileName?: string;
  filePath?: string;
  downloadUrl?: string;
  storagePath?: string;
  downloadToken?: string;
  uploadedAt?: number;
  error?: string;
  createdAt: number;
  updatedAt?: number;
  startedAt?: number;
  completedAt?: number;
  retryCount: number;
}

class DownloadService {
  private tempDir: string;

  constructor() {
    this.tempDir = getEnv().tempDir;
  }

  /**
   * Start a new download
   */
  async startDownload(request: DownloadRequest): Promise<DownloadRecord> {
    try {
      const downloadId = uuidv4();

      // Reuse metadata fetched during paste/import so start does not fail from a second extraction.
      let mediaInfo = await mediaCacheService.get(request.userId, request.mediaUrl);

      if (!mediaInfo) {
        mediaInfo = await ytDlpService.getMediaInfo(request.mediaUrl);
        await mediaCacheService.set(request.userId, request.mediaUrl, mediaInfo);
      }

      const platform = this.detectPlatform(request.mediaUrl);

      // Create download record
      const record: DownloadRecord = {
        downloadId,
        userId: request.userId,
        mediaUrl: request.mediaUrl,
        platform,
        title: mediaInfo.title,
        thumbnail: mediaInfo.thumbnail,
        quality: request.quality,
        format: request.format,
        audioOnly: request.audioOnly || false,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
        retryCount: 0,
      };

      await getDownloadsCollection().insertOne({
        _id: downloadId,
        ...record,
      } as any);

      // Add to queue
      const queue = getDownloadQueue();
      await queue.add('start', {
        downloadId,
        userId: request.userId,
        mediaUrl: request.mediaUrl,
        platform,
        quality: request.quality,
        format: request.format,
        audioOnly: request.audioOnly || false,
        title: mediaInfo.title,
      }, {
        jobId: downloadId,
      });

      logger.info(`Download queued: ${downloadId} - ${mediaInfo.title}`);
      return record;
    } catch (error) {
      logger.error('Failed to start download:', error);
      throw error;
    }
  }

  /**
   * Get download status
   */
  async getDownloadStatus(downloadId: string): Promise<DownloadRecord | null> {
    try {
      const doc = await getDownloadsCollection().findOne({ downloadId });
      return this.toDownloadRecord(doc);
    } catch (error) {
      logger.error('Failed to get download status:', error);
      return null;
    }
  }

  /**
   * Update download progress
   */
  async updateProgress(
    downloadId: string,
    progress: number,
    speed?: number,
    eta?: number
  ): Promise<void> {
    try {
      const update: Record<string, number | string> = {
        progress: Math.min(progress, 100),
        status: progress >= 100 ? 'completed' : 'downloading',
        updatedAt: Date.now(),
      };

      if (speed !== undefined) update.speed = speed;
      if (eta !== undefined) update.eta = eta;

      await getDownloadsCollection().updateOne({ downloadId }, { $set: update });
    } catch (error) {
      logger.error('Failed to update progress:', error);
    }
  }

  async updateDownload(downloadId: string, updates: Partial<DownloadRecord>): Promise<void> {
    try {
      await getDownloadsCollection().updateOne(
        { downloadId },
        {
          $set: {
            ...updates,
            updatedAt: Date.now(),
          },
        }
      );
    } catch (error) {
      logger.error('Failed to update download:', error);
      throw error;
    }
  }

  /**
   * Cancel download
   */
  async cancelDownload(downloadId: string): Promise<void> {
    try {
      await getDownloadsCollection().updateOne({ downloadId }, { $set: {
        status: 'cancelled',
        updatedAt: Date.now(),
      } });

      // Remove from queue
      const queue = getDownloadQueue();
      const job = await queue.getJob(downloadId);
      if (job) {
        await job.remove();
      }

      logger.info(`Download cancelled: ${downloadId}`);
    } catch (error) {
      logger.error('Failed to cancel download:', error);
    }
  }

  /**
   * Complete download
   */
  async completeDownload(downloadId: string, filePath: string): Promise<void> {
    try {
      const fileStats = await fs.stat(filePath);

      await getDownloadsCollection().updateOne({ downloadId }, { $set: {
        status: 'completed',
        progress: 100,
        fileSize: fileStats.size,
        filePath,
        completedAt: Date.now(),
        updatedAt: Date.now(),
      } });

      logger.info(`Download completed: ${downloadId}`);
    } catch (error) {
      logger.error('Failed to complete download:', error);
    }
  }

  /**
   * Mark download as failed
   */
  async failDownload(downloadId: string, error: string): Promise<void> {
    try {
      await getDownloadsCollection().updateOne({ downloadId }, { $set: {
        status: 'failed',
        error,
        updatedAt: Date.now(),
      } });

      logger.error(`Download failed: ${downloadId} - ${error}`);
    } catch (dbError) {
      logger.error('Failed to update download failure:', dbError);
    }
  }

  /**
   * Get user's download history
   */
  async getUserHistory(userId: string, limit: number = 50): Promise<DownloadRecord[]> {
    try {
      const docs = await getDownloadsCollection()
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();

      return docs.map((doc) => this.toDownloadRecord(doc)).filter(Boolean) as DownloadRecord[];
    } catch (error) {
      logger.error('Failed to get user history:', error);
      return [];
    }
  }

  async getActiveDownloadCount(userId: string): Promise<number> {
    return getDownloadsCollection().countDocuments({
      userId,
      status: { $in: ['queued', 'downloading', 'processing'] },
    });
  }

  /**
   * Detect platform from URL
   */
  private detectPlatform(url: string): string {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('instagram.com')) return 'instagram';
    if (url.includes('tiktok.com')) return 'tiktok';
    if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
    if (url.includes('facebook.com')) return 'facebook';
    return 'other';
  }

  /**
   * Ensure temp directory exists
   */
  async ensureTempDir(): Promise<void> {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      logger.error('Failed to create temp directory:', error);
    }
  }

  /**
   * Clean up old temp files
   */
  async cleanupOldFiles(maxAge: number = 86400000): Promise<void> {
    try {
      const files = await fs.readdir(this.tempDir);
      const now = Date.now();

      for (const file of files) {
        const filePath = path.join(this.tempDir, file);
        const stats = await fs.stat(filePath);

        if (now - stats.mtimeMs > maxAge) {
          await fs.unlink(filePath);
          logger.info(`Cleaned up old file: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Failed to cleanup old files:', error);
    }
  }

  private toDownloadRecord(doc: any): DownloadRecord | null {
    if (!doc) return null;
    const { _id, ...download } = doc;
    return download as DownloadRecord;
  }
}

export const downloadService = new DownloadService();

export default downloadService;
