/**
 * Admin Analytics Routes - System metrics and monitoring
 */

import { Router } from 'express';
import { NextFunction, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { authMiddleware, AuthRequest } from '@/middleware/authMiddleware';
import { asyncHandler } from '@/middleware/errorHandler';
import { getEnv } from '@/config/env';
import { getAppConfigCollection, getDownloadsCollection, getUsersCollection } from '@/config/mongo';
import { getDownloadQueue } from '@/queue/downloadQueue';
import { socketManager } from '@/sockets/socketManager';
import {
  getConfiguredYtDlpCookiePath,
  hasYtDlpCookies,
} from '@/services/ytDlpRuntime';
import { logger } from '@/utils/logger';
import {
  adminControlSchema,
  adminExtractorCookiesSchema,
  adminNotificationSchema,
  validateInput,
} from '@/validations/schemas';

const router = Router();

const APP_CONFIG_KEY = 'runtime';
const DEFAULT_ADMIN_CONTROL = {
  maintenanceMode: false,
  notice: '',
  maxConcurrentDownloads: 3,
};
const NOTIFICATION_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
const EXTRACTOR_COOKIE_KEY = 'extractorCookies';
const NOTIFICATION_IMAGE_TYPES: Record<string, { ext: string; mime: string }> = {
  png: { ext: 'png', mime: 'image/png' },
  jpg: { ext: 'jpg', mime: 'image/jpeg' },
  jpeg: { ext: 'jpg', mime: 'image/jpeg' },
  webp: { ext: 'webp', mime: 'image/webp' },
};

const adminMutationLimiter = rateLimit({
  windowMs: getEnv().adminMutationRateLimitWindowMs,
  max: getEnv().adminMutationRateLimitMaxRequests,
  keyGenerator: (req: AuthRequest) => req.userId || req.ip || 'unknown',
  message: 'Too many admin requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const DEFAULT_ADMIN_EMAILS = ['paw.kum.2111@gmail.com'];

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || DEFAULT_ADMIN_EMAILS.join(','))
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

const hasAdminClaim = (token: AuthRequest['firebaseToken']): boolean => {
  if (!token) return false;

  return typeof token.email === 'string' && ADMIN_EMAILS.has(token.email.toLowerCase());
};

const storeNotificationImage = async (dataUrl?: string): Promise<string | null> => {
  if (!dataUrl) return null;

  const match = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Invalid notification image');
  }

  const type = NOTIFICATION_IMAGE_TYPES[match[1].toLowerCase()];
  if (!type) {
    throw new Error('Unsupported notification image type');
  }

  const imageBuffer = Buffer.from(match[2], 'base64');
  if (imageBuffer.length <= 0 || imageBuffer.length > NOTIFICATION_IMAGE_MAX_BYTES) {
    throw new Error('Notification image must be under 4 MB');
  }

  const dir = path.join(getEnv().uploadsDir, 'notifications');
  const fileName = `${Date.now()}-${randomBytes(8).toString('hex')}.${type.ext}`;
  const filePath = path.join(dir, fileName);

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(filePath, imageBuffer, { flag: 'wx' });

  return `${getEnv().backendPublicUrl}/uploads/notifications/${fileName}`;
};

const getExtractorCookieStatus = async () => {
  const cookiePath = getConfiguredYtDlpCookiePath();
  const doc = await getAppConfigCollection().findOne({ key: EXTRACTOR_COOKIE_KEY });
  let sizeBytes = 0;

  try {
    sizeBytes = (await fs.stat(cookiePath)).size;
  } catch {
    sizeBytes = 0;
  }

  return {
    cookiesConfigured: hasYtDlpCookies(),
    cookieFileName: path.basename(cookiePath),
    sizeBytes,
    updatedAt: doc?.value?.updatedAt || null,
    updatedBy: doc?.value?.updatedBy || null,
  };
};

const adminOnly = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    if (hasAdminClaim(req.firebaseToken)) {
      next();
      return;
    }

    logger.warn(`Forbidden admin route access attempt: user=${userId} path=${req.path}`);
    res.status(403).json({ error: 'Admin access required' });
  } catch (error) {
    logger.error(`Failed to verify admin role for user=${userId}:`, error);
    res.status(500).json({ error: 'Failed to verify admin access' });
  }
};

/**
 * GET /api/admin/stats - Get system statistics
 */
router.get(
  '/stats',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const downloads = await getDownloadsCollection().find({}).toArray();
      const totalUsers = await getUsersCollection().countDocuments();

      const stats = {
        totalDownloads: downloads.length,
        completedDownloads: downloads.filter((d: any) => d.status === 'completed').length,
        failedDownloads: downloads.filter((d: any) => d.status === 'failed').length,
        failureRate: downloads.length > 0
          ? (
              (downloads.filter((d: any) => d.status === 'failed').length / downloads.length) *
              100
            ).toFixed(2)
          : '0',
        successRate: downloads.length > 0
          ? (
              (downloads.filter((d: any) => d.status === 'completed').length /
                downloads.length) *
              100
            ).toFixed(2)
          : '0',
        totalUsers,
        averageDownloadSize: downloads.length > 0
          ? Math.round(
              downloads.reduce((sum: number, d: any) => sum + (d.fileSize || 0), 0) /
                downloads.length /
                1024 /
                1024
            )
          : 0,
        platforms: getPlatformStats(downloads),
        statusBreakdown: getStatusBreakdown(downloads),
      };

      res.json(stats);
    } catch (error) {
      logger.error('Failed to get stats:', error);
      res.status(500).json({ error: 'Failed to get statistics' });
    }
  })
);

/**
 * GET /api/admin/downloads - Get download history
 */
router.get(
  '/downloads',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = parseInt(req.query.offset as string) || 0;

      const downloads = await getDownloadsCollection()
        .find({})
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit + 1)
        .toArray();

      res.json({
        downloads: downloads.map(stripMongoId),
        total: downloads.length,
        offset,
        limit,
      });
    } catch (error) {
      logger.error('Failed to get downloads:', error);
      res.status(500).json({ error: 'Failed to get downloads' });
    }
  })
);

/**
 * GET /api/admin/users - Get user statistics
 */
router.get(
  '/users',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const users = await getUsersCollection()
        .find({})
        .sort({ updatedAt: -1 })
        .limit(500)
        .toArray();

      const downloadStats = await getDownloadsCollection()
        .aggregate([
          {
            $group: {
              _id: '$userId',
              totalDownloads: { $sum: 1 },
              completedDownloads: {
                $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
              },
              failedDownloads: {
                $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
              },
              activeDownloads: {
                $sum: {
                  $cond: [
                    { $in: ['$status', ['queued', 'downloading', 'processing']] },
                    1,
                    0,
                  ],
                },
              },
              lastDownloadAt: { $max: '$createdAt' },
            },
          },
        ])
        .toArray();

      const statsByUser = new Map(downloadStats.map((item: any) => [item._id, item]));

      res.json({
        users: users.map((user: any) => {
          const userStats = statsByUser.get(user.uid) || {};
          return {
            ...stripMongoId(user),
            totalDownloads: userStats.totalDownloads || 0,
            completedDownloads: userStats.completedDownloads || 0,
            failedDownloads: userStats.failedDownloads || 0,
            activeDownloads: userStats.activeDownloads || 0,
            lastDownloadAt: userStats.lastDownloadAt || null,
          };
        }),
        total: users.length,
      });
    } catch (error) {
      logger.error('Failed to get users:', error);
      res.status(500).json({ error: 'Failed to get users' });
    }
  })
);

/**
 * GET /api/admin/control - Get runtime controls
 */
router.get(
  '/control',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const config = await getAdminControl();
      res.json(config);
    } catch (error) {
      logger.error('Failed to get admin control config:', error);
      res.status(500).json({ error: 'Failed to get admin control config' });
    }
  })
);

/**
 * PUT /api/admin/control - Update runtime controls
 */
router.put(
  '/control',
  authMiddleware,
  adminOnly,
  adminMutationLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const input = validateInput(adminControlSchema, req.body);
      const current = await getAdminControl();
      const next = {
        ...current,
        ...input,
        notice: input.notice ?? current.notice,
        updatedAt: Date.now(),
        updatedBy: req.userId,
      };

      await getAppConfigCollection().updateOne(
        { key: APP_CONFIG_KEY },
        { $set: { key: APP_CONFIG_KEY, value: next, updatedAt: Date.now() } },
        { upsert: true }
      );

      socketManager.emitToAll('admin:control-updated', {
        control: next,
      });

      res.json(next);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update admin control';
      logger.warn(`Admin control update failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/admin/extractor - Get extractor cookie status
 */
router.get(
  '/extractor',
  authMiddleware,
  adminOnly,
  asyncHandler(async (_req: AuthRequest, res) => {
    try {
      res.json(await getExtractorCookieStatus());
    } catch (error) {
      logger.error('Failed to get extractor status:', error);
      res.status(500).json({ error: 'Failed to get extractor status' });
    }
  })
);

/**
 * POST /api/admin/extractor/cookies - Upload yt-dlp cookies.txt
 */
router.post(
  '/extractor/cookies',
  authMiddleware,
  adminOnly,
  adminMutationLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const input = validateInput(adminExtractorCookiesSchema, req.body);
      const cookiePath = getConfiguredYtDlpCookiePath();
      const now = Date.now();

      await fs.mkdir(path.dirname(cookiePath), { recursive: true });
      await fs.writeFile(cookiePath, input.cookiesText.replace(/\r\n/g, '\n'), {
        encoding: 'utf8',
        mode: 0o600,
      });
      await fs.chmod(cookiePath, 0o600).catch(() => {});

      await getAppConfigCollection().updateOne(
        { key: EXTRACTOR_COOKIE_KEY },
        {
          $set: {
            key: EXTRACTOR_COOKIE_KEY,
            value: {
              updatedAt: now,
              updatedBy: req.userId,
              fileName: path.basename(cookiePath),
            },
            updatedAt: now,
          },
        },
        { upsert: true }
      );

      logger.info(`Extractor cookies updated by ${req.userId}`);
      res.json(await getExtractorCookieStatus());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update extractor cookies';
      logger.warn(`Extractor cookie update failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * DELETE /api/admin/extractor/cookies - Remove yt-dlp cookies.txt
 */
router.delete(
  '/extractor/cookies',
  authMiddleware,
  adminOnly,
  adminMutationLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const cookiePath = getConfiguredYtDlpCookiePath();
      await fs.unlink(cookiePath).catch(() => {});
      await getAppConfigCollection().updateOne(
        { key: EXTRACTOR_COOKIE_KEY },
        {
          $set: {
            key: EXTRACTOR_COOKIE_KEY,
            value: {
              updatedAt: Date.now(),
              updatedBy: req.userId,
              removed: true,
            },
            updatedAt: Date.now(),
          },
        },
        { upsert: true }
      );

      logger.info(`Extractor cookies removed by ${req.userId}`);
      res.json(await getExtractorCookieStatus());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove extractor cookies';
      logger.warn(`Extractor cookie remove failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * POST /api/admin/notifications - Send in-app push notification event
 */
router.post(
  '/notifications',
  authMiddleware,
  adminOnly,
  adminMutationLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const input = validateInput(adminNotificationSchema, req.body);
      const createdAt = Date.now();
      const uploadedImageUrl = await storeNotificationImage(input.imageData);
      const imageSource = uploadedImageUrl || input.imageUrl || null;
      const notification = {
        id: `admin-${createdAt}`,
        title: input.title,
        message: input.message,
        imageUrl: imageSource,
        sentBy: req.userId,
        targetUserId: input.userId || null,
        createdAt,
        timestamp: createdAt,
      };

      if (input.userId) {
        socketManager.emitToUser(input.userId, 'notification:push', notification);
      } else {
        socketManager.emitToAll('notification:push', notification);
      }

      await getAppConfigCollection().updateOne(
        { key: 'lastAdminNotification' },
        { $set: { key: 'lastAdminNotification', value: notification, updatedAt: Date.now() } },
        { upsert: true }
      );

      logger.info(
        `Admin notification sent by ${req.userId} target=${input.userId || 'all'} title=${input.title}`
      );
      res.json({ success: true, notification });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send notification';
      logger.warn(`Admin notification failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/admin/errors - Get recent errors
 */
router.get(
  '/errors',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const failedDownloads = await getDownloadsCollection()
        .find({ status: 'failed' })
        .sort({ updatedAt: -1 })
        .limit(50)
        .toArray();

      const errors = failedDownloads.map((download: any) => ({
        downloadId: download.downloadId,
        error: download.error,
        url: download.mediaUrl,
        userId: download.userId,
        failedAt: download.completedAt,
      }));

      res.json({
        errors,
        total: errors.length,
      });
    } catch (error) {
      logger.error('Failed to get errors:', error);
      res.status(500).json({ error: 'Failed to get errors' });
    }
  })
);

/**
 * GET /api/admin/queue - Get queue health
 */
router.get(
  '/queue',
  authMiddleware,
  adminOnly,
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const queue = getDownloadQueue();

      const counts = await queue.getJobCounts();
      const active = await queue.getActiveCount();
      const delayed = await queue.getDelayedCount();

      res.json({
        queue: {
          waiting: counts.waiting,
          active: counts.active,
          completed: counts.completed,
          failed: counts.failed,
          delayed: counts.delayed,
          paused: counts.paused,
        },
        activeCount: active,
        delayedCount: delayed,
      });
    } catch (error) {
      logger.error('Failed to get queue status:', error);
      res.status(500).json({ error: 'Failed to get queue status' });
    }
  })
);

/**
 * Helper: Get platform breakdown
 */
function getPlatformStats(downloads: any[]) {
  const platforms: Record<string, number> = {};

  downloads.forEach((d) => {
    platforms[d.platform] = (platforms[d.platform] || 0) + 1;
  });

  return platforms;
}

/**
 * Helper: Get status breakdown
 */
function getStatusBreakdown(downloads: any[]) {
  const statuses: Record<string, number> = {};

  downloads.forEach((d) => {
    statuses[d.status] = (statuses[d.status] || 0) + 1;
  });

  return statuses;
}

function stripMongoId(doc: any) {
  const { _id, ...rest } = doc;
  return rest;
}

async function getAdminControl() {
  const doc = await getAppConfigCollection().findOne({ key: APP_CONFIG_KEY });
  const value = typeof doc?.value === 'object' && doc.value ? doc.value : {};

  return {
    ...DEFAULT_ADMIN_CONTROL,
    ...value,
  };
}

export default router;
