/**
 * Download Routes - Download operation endpoints
 */

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getEnv } from '@/config/env';
import { authMiddleware, AuthRequest } from '@/middleware/authMiddleware';
import { asyncHandler } from '@/middleware/errorHandler';
import { getAppConfigCollection } from '@/config/mongo';
import downloadService from '@/services/downloadService';
import { logger } from '@/utils/logger';
import {
  validateInput,
  downloadStartSchema,
  downloadIdSchema,
  MAX_CONCURRENT_DOWNLOADS_PER_USER,
} from '@/validations/schemas';

const router = Router();
const env = getEnv();

const startDownloadLimiter = rateLimit({
  windowMs: env.downloadStartRateLimitWindowMs,
  max: env.downloadStartRateLimitMaxRequests,
  keyGenerator: (req: AuthRequest) => req.userId || req.ip || 'unknown',
  message: 'Too many download start requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * POST /api/downloads/start - Start a new download
 */
router.post(
  '/start',
  authMiddleware,
  startDownloadLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      // Validate input
      const downloadData = validateInput(downloadStartSchema, req.body);
      const runtimeControl = await getRuntimeControl();

      if (runtimeControl.maintenanceMode) {
        res.status(503).json({
          error: runtimeControl.notice || 'Downloads are temporarily paused by admin.',
        });
        return;
      }

      // Check concurrent download limit
      const activeDownloads = await downloadService.getActiveDownloadCount(req.userId!);
      const maxConcurrentDownloads = runtimeControl.maxConcurrentDownloads || MAX_CONCURRENT_DOWNLOADS_PER_USER;

      if (activeDownloads >= maxConcurrentDownloads) {
        res.status(429).json({
          error: `Maximum ${maxConcurrentDownloads} concurrent downloads per user`,
        });
        return;
      }

      const download = await downloadService.startDownload({
        userId: req.userId!,
        mediaUrl: downloadData.mediaUrl,
        quality: downloadData.quality,
        format: downloadData.format || 'mp4',
        audioOnly: downloadData.audioOnly || false,
      });

      res.json({ success: true, download });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start download';
      logger.warn(`Download start failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/downloads/:downloadId - Get download status
 */
router.get(
  '/:downloadId',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const { downloadId } = validateInput(downloadIdSchema, { downloadId: req.params.downloadId });

      const download = await downloadService.getDownloadStatus(downloadId);

      if (!download) {
        res.status(404).json({ error: 'Download not found' });
        return;
      }

      // Verify ownership
      if (download.userId !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      res.json(download);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get download status';
      res.status(400).json({ error: message });
    }
  })
);

/**
 * POST /api/downloads/:downloadId/cancel - Cancel a download
 */
router.post(
  '/:downloadId/cancel',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const { downloadId } = validateInput(downloadIdSchema, { downloadId: req.params.downloadId });

      const download = await downloadService.getDownloadStatus(downloadId);

      if (!download) {
        res.status(404).json({ error: 'Download not found' });
        return;
      }

      // Verify ownership
      if (download.userId !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      await downloadService.cancelDownload(downloadId);
      res.json({ success: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to cancel download';
      logger.warn(`Download cancel failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/downloads - Get user's download history
 */
router.get(
  '/',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 500);

      const history = await downloadService.getUserHistory(req.userId!, limit);
      res.json(history);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get download history';
      logger.warn(`History fetch failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * POST /api/downloads/:downloadId/stream-url
 *
 * Returns a FRESH direct CDN stream URL for a completed download.
 * Use this when the stored downloadUrl may have expired (YouTube CDN URLs expire in ~30–60s).
 * Called by the client for history/restart downloads; new downloads use the socket URL directly.
 */
router.post(
  '/:downloadId/stream-url',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const { downloadId } = validateInput(downloadIdSchema, { downloadId: req.params.downloadId });
      const download = await downloadService.getDownloadStatus(downloadId);

      if (!download) {
        res.status(404).json({ error: 'Download not found' });
        return;
      }

      if (download.userId !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      if (download.status !== 'completed') {
        res.status(400).json({ error: 'Download is not completed yet' });
        return;
      }

      if (!download.mediaUrl || !download.quality) {
        res.status(400).json({ error: 'Download metadata missing — cannot regenerate URL' });
        return;
      }

      // Lazy import to avoid circular deps
      const { default: ytDlpService } = await import('@/services/ytDlpService');
      const freshUrl = await ytDlpService.getFreshStreamUrl(download.mediaUrl, download.quality, download.audioOnly ?? false);

      logger.info(`Fresh stream URL generated for ${downloadId}`);
      res.json({ streamUrl: freshUrl, downloadId, expiresInSeconds: 55 });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get stream URL';
      logger.warn(`Stream URL generation failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

export default router;


async function getRuntimeControl(): Promise<{
  maintenanceMode: boolean;
  notice: string;
  maxConcurrentDownloads: number;
}> {
  const doc = await getAppConfigCollection().findOne({ key: 'runtime' });
  const value = typeof doc?.value === 'object' && doc.value ? doc.value : {};
  const maxConcurrentDownloads =
    typeof value.maxConcurrentDownloads === 'number'
      ? value.maxConcurrentDownloads
      : MAX_CONCURRENT_DOWNLOADS_PER_USER;

  return {
    maintenanceMode: value.maintenanceMode === true,
    notice: typeof value.notice === 'string' ? value.notice : '',
    maxConcurrentDownloads,
  };
}
