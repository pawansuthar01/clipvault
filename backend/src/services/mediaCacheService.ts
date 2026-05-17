import { createHash } from 'crypto';
import { getMediaCacheCollection } from '@/config/mongo';
import { MediaInfo } from '@/services/ytDlpService';
import { logger } from '@/utils/logger';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function normalizeUrl(url: string): string {
  return url.trim();
}

function hashUrl(url: string): string {
  return createHash('sha256').update(normalizeUrl(url)).digest('hex');
}

export class MediaCacheService {
  async get(userId: string, url: string): Promise<MediaInfo | null> {
    try {
      const doc = await getMediaCacheCollection().findOne({
        userId,
        urlHash: hashUrl(url),
        expiresAt: { $gt: new Date() },
      });

      return (doc?.mediaInfo as MediaInfo | undefined) || null;
    } catch (error) {
      logger.warn('Failed to read media cache:', error);
      return null;
    }
  }

  async set(userId: string, url: string, mediaInfo: MediaInfo): Promise<void> {
    try {
      const now = new Date();
      await getMediaCacheCollection().updateOne(
        { userId, urlHash: hashUrl(url) },
        {
          $set: {
            userId,
            url: normalizeUrl(url),
            urlHash: hashUrl(url),
            mediaInfo,
            updatedAt: now,
            expiresAt: new Date(now.getTime() + CACHE_TTL_MS),
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      logger.warn('Failed to write media cache:', error);
    }
  }
}

export const mediaCacheService = new MediaCacheService();
export default mediaCacheService;
