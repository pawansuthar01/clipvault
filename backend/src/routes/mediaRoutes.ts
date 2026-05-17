/**
 * Media Routes - Media information endpoints
 */

import { Router } from 'express';
import { authMiddleware, AuthRequest } from '@/middleware/authMiddleware';
import { asyncHandler } from '@/middleware/errorHandler';
import { mediaCacheService } from '@/services/mediaCacheService';
import ytDlpService from '@/services/ytDlpService';
import { logger } from '@/utils/logger';
import { validateInput, mediaUrlSchema } from '@/validations/schemas';

const router = Router();

/**
 * GET /api/media/info - Get media information
 */
router.get(
  '/info',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'URL is required' });
      return;
    }

    try {
      // Validate URL
      validateInput(mediaUrlSchema, { url });

      const mediaInfo = await ytDlpService.getMediaInfo(url);
      await mediaCacheService.set(req.userId!, url, mediaInfo);
      res.json(mediaInfo);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to extract media information';
      logger.warn(`Media extraction failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/media/qualities - Get available qualities
 */
router.get(
  '/qualities',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'URL is required' });
      return;
    }

    try {
      validateInput(mediaUrlSchema, { url });

      const cachedMediaInfo = await mediaCacheService.get(req.userId!, url);
      const qualities = cachedMediaInfo
        ? ytDlpService.getQualityOptionsFromMediaInfo(cachedMediaInfo)
        : await ytDlpService.getQualityOptions(url);
      res.json(qualities);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to extract quality options';
      logger.warn(`Quality extraction failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

/**
 * GET /api/media/formats - Get available formats
 */
router.get(
  '/formats',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'URL is required' });
      return;
    }

    try {
      validateInput(mediaUrlSchema, { url });

      const cachedMediaInfo = await mediaCacheService.get(req.userId!, url);
      const formats = cachedMediaInfo
        ? ytDlpService.getFormatOptionsFromMediaInfo(cachedMediaInfo)
        : await ytDlpService.getFormatOptions(url);
      res.json(formats);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to extract format options';
      logger.warn(`Format extraction failed: ${message}`);
      res.status(400).json({ error: message });
    }
  })
);

export default router;
