/**
 * Server Entry Point
 */

import 'dotenv/config';
import http from 'http';
import { createApp } from '@/app';
import socketManager from '@/sockets/socketManager';
import { closeQueue, initializeQueue } from '@/queue/downloadQueue';
import { setupQueueSocketEvents } from '@/sockets/queueEvents';
import downloadService from '@/services/downloadService';
import { logger } from '@/utils/logger';
import { closeRedis } from '@/config/redis';
import { validateEnvironment } from '@/config/env';
import { closeMongo, connectMongo } from '@/config/mongo';

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

async function startServer() {
  try {
    validateEnvironment();
    await connectMongo();

    // Create Express app
    const app = createApp();

    // Create HTTP server
    const httpServer = http.createServer(app);

    // Initialize Socket.IO
    socketManager.initialize(httpServer);

    // Initialize download queue
    await initializeQueue();

    // Setup Queue → Socket.IO event forwarding
    await setupQueueSocketEvents();

    // Ensure temp directory exists
    await downloadService.ensureTempDir();

    // Start server
    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server running on http://localhost:${PORT}`);
      logger.info(`Environment: ${NODE_ENV}`);
      logger.info(`Connected clients: ${socketManager.getConnectedUserCount()}`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`\n${signal} received, shutting down gracefully...`);

      // Stop accepting new connections
      httpServer.close(async () => {
        logger.info('HTTP server closed');

        try {
          await closeQueue();
          logger.info('Download queue closed');

          // Close Redis
          await closeRedis();
          logger.info('Redis connection closed');

          await closeMongo();
          logger.info('MongoDB connection closed');

          logger.info('Graceful shutdown complete');
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown:', error);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    // Handle signals
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
