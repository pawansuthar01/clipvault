/**
 * Queue Configuration - BullMQ with Redis
 */

import { Queue, QueueEvents } from 'bullmq';
import { connectRedis, getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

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

let downloadQueue: Queue<DownloadJobData> | null = null;
let downloadQueueEvents: QueueEvents | null = null;

export async function initializeQueue() {
  try {
    await connectRedis();
    const redis = getRedisClient();

    downloadQueue = new Queue<DownloadJobData>('downloads', {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 300, // Keep for 5 minutes
        },
        removeOnFail: {
          age: 86400, // Keep for 1 day
        },
      },
    });

    downloadQueueEvents = new QueueEvents('downloads', { connection: redis });
    await downloadQueueEvents.waitUntilReady();

    downloadQueue.on('error', (error) => {
      logger.error('Download queue error:', error);
    });

    downloadQueueEvents.on('completed', ({ jobId }) => {
      logger.info(`Job ${jobId} completed`);
    });

    downloadQueueEvents.on('failed', ({ jobId, failedReason }) => {
      logger.error(`Job ${jobId} failed: ${failedReason}`);
    });

    logger.info('Download queue initialized');
    return downloadQueue;
  } catch (error) {
    logger.error('Failed to initialize queue:', error);
    throw error;
  }
}

export function getDownloadQueue() {
  if (!downloadQueue) {
    throw new Error('Download queue not initialized');
  }
  return downloadQueue;
}

export function getDownloadQueueEvents() {
  if (!downloadQueueEvents) {
    throw new Error('Download queue events not initialized');
  }
  return downloadQueueEvents;
}

export async function closeQueue() {
  if (downloadQueue) {
    await downloadQueue.close();
    downloadQueue = null;
  }
  if (downloadQueueEvents) {
    await downloadQueueEvents.close();
    downloadQueueEvents = null;
  }
}

export default initializeQueue;
