/**
 * Download Worker - Processes download jobs from BullMQ queue
 *
 * ARCHITECTURE (direct-to-device):
 *   OLD: yt-dlp download → server disk → mobile re-downloads from server   (2× download, very slow)
 *   NEW: yt-dlp -g → extract CDN URL → mobile downloads directly from CDN  (1× download, fast)
 *
 * Supported platforms: YouTube, Instagram, TikTok, Twitter/X, Facebook
 * The worker only extracts the direct stream URL — no server-side file is ever written.
 */

import 'dotenv/config';
import { Worker, Job, UnrecoverableError } from 'bullmq';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { connectRedis, getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';
import { downloadService } from '@/services/downloadService';
import { getEnv, validateEnvironment } from '@/config/env';
import { closeMongo, connectMongo } from '@/config/mongo';
import { getYtDlpPublicError, getYtDlpRuntimeArgs } from '@/services/ytDlpRuntime';

const execFileAsync = promisify(execFile);

// If a download stays in 'downloading' for more than this, consider it stuck
const STUCK_DOWNLOAD_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export interface DownloadJobData {
  downloadId: string;
  userId: string;
  mediaUrl: string;
  platform: string;
  quality: string;
  format: string;
  audioOnly: boolean;
  title: string;
}

class DownloadWorker {
  private worker: Worker<DownloadJobData> | null = null;
  private stuckCheckInterval: ReturnType<typeof setInterval> | null = null;

  /**
   * Initialize and start the worker
   */
  async start() {
    try {
      validateEnvironment();
      await connectRedis();
      await connectMongo();
      const redis = getRedisClient();

      this.worker = new Worker('downloads', this.processJob.bind(this), {
        connection: redis,
        concurrency: 5,
      });

      this.worker.on('completed', (job) => {
        logger.info(`Job ${job.id} completed successfully`);
      });

      this.worker.on('failed', (job, error) => {
        logger.error(`Job ${job?.id} failed: ${error.message}`);
      });

      // Periodically mark downloads that are stuck in 'downloading' as failed
      this.stuckCheckInterval = setInterval(() => {
        this.recoverStuckDownloads().catch((err) => {
          logger.warn('Stuck download recovery error:', err);
        });
      }, 5 * 60 * 1000); // every 5 minutes

      logger.info('Download worker started (direct-to-device mode)');
    } catch (error) {
      logger.error('Failed to start worker:', error);
      throw error;
    }
  }

  /**
   * Process a download job.
   *
   * Steps:
   *   1. Mark status = downloading (progress 10%)
   *   2. Run `yt-dlp -g` to extract the direct CDN stream URL (a few seconds, no file I/O)
   *   3. Mark status = completed with downloadUrl = CDN URL (progress 100%)
   *   4. Socket.IO emits `download:completed` with the direct URL
   *   5. Mobile client's Android DownloadManager pulls the file straight from CDN
   */
  private async processJob(job: Job<DownloadJobData>) {
    const { downloadId, mediaUrl, quality, audioOnly, platform } = job.data;

    try {
      logger.info(`[${downloadId}] Extracting direct URL — platform: ${platform}`);

      await downloadService.updateDownload(downloadId, {
        status: 'downloading',
        startedAt: Date.now(),
        progress: 10,
      });
      await job.updateProgress({ progress: 10 });

      // Extract the direct CDN URL via yt-dlp -g (no file download on server)
      const directUrl = await this.extractDirectUrl(mediaUrl, quality, audioOnly);

      await downloadService.updateProgress(downloadId, 90);
      await job.updateProgress({ progress: 90 });

      // Store direct URL — client will use it to download straight to device
      await downloadService.updateDownload(downloadId, {
        status: 'completed',
        progress: 100,
        downloadUrl: directUrl,
        completedAt: Date.now(),
      });
      await job.updateProgress({ progress: 100 });

      logger.info(`[${downloadId}] CDN URL extracted — ready for device download`);

      return {
        success: true,
        downloadId,
        downloadUrl: directUrl,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`[${downloadId}] Job failed: ${message}`);

      await downloadService.failDownload(downloadId, message);

      // Permanent failures — do not retry
      const isPermanent =
        message.includes('unavailable') ||
        message.includes('private') ||
        message.includes('removed') ||
        message.includes('Unsupported URL') ||
        message.includes('not a valid URL') ||
        message.includes('copyright');

      if (isPermanent) {
        throw new UnrecoverableError(message);
      }

      throw error;
    }
  }

  /**
   * Extract the direct CDN stream URL using `yt-dlp -g`.
   *
   * Platform notes:
   *   - YouTube: returns DASH streams (may be 2 lines). We use `best[ext=mp4]` for single-stream.
   *   - Instagram / TikTok / Twitter: always single progressive mp4 — any format selector works.
   *   - Facebook: may need cookies; returns signed mp4 URLs.
   *
   * Takes 1–5 seconds on average (just an HTTP metadata request, no download).
   */
  private async extractDirectUrl(
    mediaUrl: string,
    quality: string,
    audioOnly: boolean
  ): Promise<string> {
    const env = getEnv();
    const formatSelector = this.buildFormatSelector(quality, audioOnly, mediaUrl);
    const timeoutMs = (env.downloadTimeout as number) || 120_000;

    const args = [
      '--no-playlist',
      '--socket-timeout', '30',
      ...getYtDlpRuntimeArgs(),
      '-f', formatSelector,
      '-g',              // Print direct URL(s) only — no file download
      '--no-warnings',
      mediaUrl,
    ];

    logger.info(`[yt-dlp -g] format="${formatSelector}" url="${mediaUrl.substring(0, 60)}..."`);

    try {
      const { stdout, stderr } = await execFileAsync(env.ytDlpPath, args, {
        encoding: 'utf-8',
        timeout: timeoutMs,
        maxBuffer: 10 * 1024 * 1024,
      });

      // yt-dlp -g returns one line per stream. For merged (DASH) formats: line1=video, line2=audio.
      // Since we prefer single-stream selectors, we normally get 1 URL.
      // If 2 URLs are returned (fallback), use the first (video stream — highest quality available).
      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) {
        throw new Error(`yt-dlp returned no URL. ${stderr ? `Error: ${stderr.substring(0, 200)}` : ''}`);
      }

      const directUrl = lines[0].trim();
      logger.info(`[${mediaUrl.substring(0, 40)}] Direct URL: ${directUrl.substring(0, 80)}...`);
      return directUrl;
    } catch (error: any) {
      const stderr: string = error?.stderr || error?.message || '';
      const publicErr = getYtDlpPublicError({ stderr, message: error?.message }, mediaUrl);
      throw new Error(publicErr);
    }
  }

  /**
   * Build the yt-dlp format selector.
   *
   * Priority: single-file progressive mp4 (no muxing) → best available
   * This ensures Android DownloadManager gets a single URL it can handle.
   *
   * For YouTube specifically: `best[ext=mp4]` gives progressive streams up to ~720p.
   * 1080p+ requires DASH (2 streams) which can't be handled by DownloadManager directly.
   *
   * For Instagram/TikTok/Twitter/Facebook: always single-stream mp4 — any quality.
   */
  private buildFormatSelector(quality: string, audioOnly: boolean, mediaUrl: string): string {
    if (audioOnly) {
      return 'bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio/best';
    }

    const isYouTube =
      mediaUrl.includes('youtube.com') || mediaUrl.includes('youtu.be');

    const heightMatch = quality.match(/(\d{3,4})/);
    if (heightMatch) {
      const height = parseInt(heightMatch[1], 10);

      if (isYouTube) {
        // For YouTube: cap at 720p for single-stream compatibility.
        // Higher qualities require DASH muxing which DownloadManager can't do.
        const effectiveHeight = Math.min(height, 720);
        return `best[height<=${effectiveHeight}][ext=mp4]/best[height<=${effectiveHeight}]/best[ext=mp4]/best`;
      }

      // Instagram/TikTok/Twitter: single-stream mp4, full quality available
      return `best[height<=${height}][ext=mp4]/best[height<=${height}]/best[ext=mp4]/best`;
    }

    if (isYouTube) {
      // Default: best progressive mp4 (max ~720p single-stream)
      return 'best[ext=mp4][height<=720]/best[ext=mp4]/best[height<=720]/best';
    }

    // Other platforms: best available single-stream
    return 'best[ext=mp4]/best';
  }

  /**
   * Recover downloads that have been stuck in 'downloading' state beyond the timeout.
   * This handles cases where the worker crashed mid-job.
   */
  private async recoverStuckDownloads(): Promise<void> {
    const { getDownloadsCollection } = await import('@/config/mongo');
    const cutoff = Date.now() - STUCK_DOWNLOAD_TIMEOUT_MS;

    const stuckDownloads = await getDownloadsCollection()
      .find({
        status: 'downloading',
        startedAt: { $lt: cutoff },
      })
      .toArray();

    for (const download of stuckDownloads) {
      logger.warn(`[${download.downloadId}] Marking stuck download as failed`);
      await downloadService.failDownload(
        download.downloadId,
        'Download timed out. Please try again.'
      );
    }
  }

  /**
   * Stop the worker
   */
  async stop() {
    if (this.stuckCheckInterval) {
      clearInterval(this.stuckCheckInterval);
    }
    if (this.worker) {
      await this.worker.close();
      logger.info('Download worker stopped');
    }
    await closeMongo();
  }
}

export const downloadWorker = new DownloadWorker();

if (require.main === module) {
  downloadWorker.start().catch((error) => {
    logger.error('Worker failed to start:', error);
    process.exit(1);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, stopping worker...`);
    await downloadWorker.stop();
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    shutdown('SIGTERM').catch((error) => {
      logger.error('Worker shutdown failed:', error);
      process.exit(1);
    });
  });

  process.on('SIGINT', () => {
    shutdown('SIGINT').catch((error) => {
      logger.error('Worker shutdown failed:', error);
      process.exit(1);
    });
  });
}

export default downloadWorker;
