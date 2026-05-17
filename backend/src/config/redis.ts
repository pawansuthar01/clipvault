/**
 * Redis Connection Configuration for BullMQ.
 */

import IORedis, { Redis } from 'ioredis';
import { logger } from '@/utils/logger';

let redisClient: Redis | null = null;

function createRedisClient(): Redis {
  return new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (retries) => {
      if (retries > 10) {
        logger.error('Redis: Max retries reached');
        return null;
      }
      return Math.min(retries * 100, 2000);
    },
  });
}

export async function connectRedis() {
  if (!redisClient) {
    redisClient = createRedisClient();
    redisClient.on('error', (err) => logger.error('Redis error:', err));
    redisClient.on('connect', () => logger.info('Redis connected'));
    redisClient.on('ready', () => logger.info('Redis ready'));
    redisClient.on('reconnecting', () => logger.warn('Redis reconnecting'));
  }

  await redisClient.ping();
  return redisClient;
}

export function getRedisClient() {
  if (!redisClient) {
    redisClient = createRedisClient();
    redisClient.on('error', (err) => logger.error('Redis error:', err));
  }
  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

export default connectRedis;
