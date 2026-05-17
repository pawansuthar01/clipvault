/**
 * Environment Validation
 */

import { logger } from '@/utils/logger';

const requiredEnvVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
  'JWT_SECRET',
];

const optionalEnvVars = [
  'REDIS_URL',
  'MONGO_URI',
  'MONGO_DB_NAME',
  'BACKEND_PUBLIC_URL',
  'PORT',
  'LOG_LEVEL',
  'NODE_ENV',
  'YT_DLP_JS_RUNTIME',
  'YT_DLP_EXTRACTOR_ARGS',
  'YT_DLP_COOKIES_PATH',
  'YOUTUBE_COOKIES_PATH',
  'YT_DLP_COOKIES_FROM_BROWSER',
  'YT_DLP_USER_AGENT',
  'YT_DLP_ACCEPT_LANGUAGE',
  'RATE_LIMIT_WINDOW_MS',
  'RATE_LIMIT_MAX_REQUESTS',
  'DOWNLOAD_START_RATE_LIMIT_WINDOW_MS',
  'DOWNLOAD_START_RATE_LIMIT_MAX_REQUESTS',
  'ADMIN_MUTATION_RATE_LIMIT_WINDOW_MS',
  'ADMIN_MUTATION_RATE_LIMIT_MAX_REQUESTS',
];

export function validateEnvironment() {
  const missing: string[] = [];

  requiredEnvVars.forEach((envVar) => {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  });

  if (missing.length > 0) {
    logger.error(`Missing required environment variables: ${missing.join(', ')}`);
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  logger.info('Environment validation passed');
}

export function getEnv() {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    logLevel: process.env.LOG_LEVEL || 'info',
    redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
    mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017',
    mongoDbName: process.env.MONGO_DB_NAME || 'yt_video_downloader',
    backendPublicUrl: (process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || '5000'}`).replace(/\/+$/, ''),
    jwtSecret: process.env.JWT_SECRET,
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY,
    firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    storageBucket:
      process.env.FIREBASE_STORAGE_BUCKET ||
      (process.env.FIREBASE_PROJECT_ID ? `${process.env.FIREBASE_PROJECT_ID}.appspot.com` : undefined),
    maxDownloadSize: parseInt(process.env.MAX_DOWNLOAD_SIZE || '5368709120', 10),
    ytDlpPath: process.env.YT_DLP_PATH || 'yt-dlp',
    ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
    ffprobePath: process.env.FFPROBE_PATH || 'ffprobe',
    tempDir: process.env.TEMP_DIR || './temp',
    uploadsDir: process.env.UPLOADS_DIR || './uploads',
    maxConcurrentDownloads: parseInt(process.env.MAX_CONCURRENT_DOWNLOADS || '3', 10),
    downloadTimeout: parseInt(process.env.DOWNLOAD_TIMEOUT || '3600000', 10),
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '2000', 10),
    downloadStartRateLimitWindowMs: parseInt(process.env.DOWNLOAD_START_RATE_LIMIT_WINDOW_MS || '60000', 10),
    downloadStartRateLimitMaxRequests: parseInt(process.env.DOWNLOAD_START_RATE_LIMIT_MAX_REQUESTS || '60', 10),
    adminMutationRateLimitWindowMs: parseInt(process.env.ADMIN_MUTATION_RATE_LIMIT_WINDOW_MS || '60000', 10),
    adminMutationRateLimitMaxRequests: parseInt(process.env.ADMIN_MUTATION_RATE_LIMIT_MAX_REQUESTS || '120', 10),
  };
}

export default { validateEnvironment, getEnv };
