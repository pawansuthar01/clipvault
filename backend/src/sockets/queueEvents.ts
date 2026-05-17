/**
 * Socket.IO Events Service - Emits real progress from worker
 */

import { socketManager } from '@/sockets/socketManager';
import { logger } from '@/utils/logger';
import { getDownloadQueue, getDownloadQueueEvents } from '@/queue/downloadQueue';
import { getDownloadsCollection } from '@/config/mongo';

function parseQueueEventData(data: unknown): unknown {
  if (typeof data !== 'string') return data;

  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

/**
 * Setup queue event listeners for Socket.IO emission
 */
export async function setupQueueSocketEvents() {
  try {
    const queue = getDownloadQueue();
    const queueEvents = getDownloadQueueEvents();

    // 'active' fires as soon as the worker picks up the job (before yt-dlp runs)
    // This gives the client "Extracting download link..." feedback immediately
    queueEvents.on('active', async ({ jobId }) => {
      const job = await queue.getJob(jobId);
      const downloadId = job?.data.downloadId || jobId;
      logger.debug(`Job active (extracting URL): ${downloadId}`);
      socketManager.emitStarted(downloadId, { platform: job?.data.platform || 'unknown' });
      socketManager.emitProgress(downloadId, 10);
    });

    queueEvents.on('progress', async ({ jobId, data }) => {
      const job = await queue.getJob(jobId);
      const downloadId = job?.data.downloadId || jobId;
      const parsedData = parseQueueEventData(data);
      const progressData = typeof parsedData === 'object' && parsedData !== null
        ? (parsedData as { progress?: number; speed?: number; eta?: number })
        : null;
      const progress = typeof parsedData === 'number' ? parsedData : progressData?.progress;
      const speed = progressData?.speed;
      const eta = progressData?.eta;

      logger.debug(`Progress update: ${downloadId} - ${progress}%`);
      socketManager.emitProgress(downloadId, progress || 0, speed, eta);
    });

    queueEvents.on('completed', async ({ jobId, returnvalue }) => {
      const job = await queue.getJob(jobId);
      const downloadId = job?.data.downloadId || jobId;
      const result =
        typeof returnvalue === 'string' ? JSON.parse(returnvalue || '{}') : returnvalue || {};

      logger.info(`Job completed: ${downloadId}`);
      socketManager.emitComplete(downloadId, result.downloadUrl, result.fileSize);
    });

    queueEvents.on('failed', async ({ jobId, failedReason }) => {
      const job = await queue.getJob(jobId);
      const downloadId = job?.data.downloadId || jobId;

      if (downloadId) {
        logger.error(`Job failed: ${downloadId} - ${failedReason}`);
        socketManager.emitError(downloadId, failedReason);
      }
    });

    getDownloadsCollection().findOne({}).catch((error) => {
      logger.warn('MongoDB queue event readiness probe failed:', error);
    });

    logger.info('Queue Socket.IO listeners registered');
  } catch (error) {
    logger.error('Failed to setup queue socket events:', error);
  }
}

export default setupQueueSocketEvents;
