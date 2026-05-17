/**
 * Health Routes - System health and status endpoints
 */

import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import ytDlpService from '@/services/ytDlpService';
import ffmpegService from '@/services/ffmpegService';
import { getRedisClient } from '@/config/redis';
import { isMongoConnected } from '@/config/mongo';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/health - System health check
 */
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    try {
      const redis = getRedisClient();
      const ytdlpInstalled = await ytDlpService.isInstalled();
      const ffmpegInstalled = await ffmpegService.isInstalled();

      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        services: {
          redis: redis ? 'connected' : 'disconnected',
          mongo: isMongoConnected() ? 'connected' : 'disconnected',
          ytdlp: ytdlpInstalled ? 'available' : 'unavailable',
          ffmpeg: ffmpegInstalled ? 'available' : 'unavailable',
        },
        memory: {
          heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        },
      });
    } catch (error) {
      logger.error('Health check error:', error);
      res.status(500).json({ status: 'error', message: 'Health check failed' });
    }
  })
);

/**
 * GET /api/status - Service status
 */
router.get(
  '/status',
  asyncHandler(async (req, res) => {
    try {
      const redis = getRedisClient();

      res.json({
        status: 'running',
        timestamp: new Date().toISOString(),
        redis: {
          connected: redis?.status === 'ready',
        },
        mongo: {
          connected: isMongoConnected(),
        },
      });
    } catch (error) {
      logger.error('Status check error:', error);
      res.status(500).json({ status: 'error' });
    }
  })
);

export default router;
