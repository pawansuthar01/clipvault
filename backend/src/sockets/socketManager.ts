/**
 * Socket.IO Manager - Real-time communication setup
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { logger } from '@/utils/logger';
import { firebaseAuth } from '@/config/firebase';
import downloadService from '@/services/downloadService';
import { corsOriginCallback } from '@/config/cors';

interface SocketUser {
  userId: string;
  downloadIds: Set<string>;
}

class SocketManager {
  private io: SocketIOServer | null = null;
  private connectedUsers = new Map<string, SocketUser>();

  /**
   * Initialize Socket.IO server
   */
  initialize(httpServer: HTTPServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: corsOriginCallback,
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    this.setupMiddleware();
    this.setupConnectionHandlers();

    logger.info('Socket.IO initialized');
    return this.io;
  }

  /**
   * Setup authentication middleware
   */
  private setupMiddleware() {
    if (!this.io) return;

    this.io.use(async (socket, next) => {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error'));
      }

      try {
        const decodedToken = await firebaseAuth.verifyIdToken(token);
        socket.data.token = token;
        socket.data.userId = decodedToken.uid;
        next();
      } catch (error) {
        logger.warn('Socket authentication failed:', error);
        next(new Error('Authentication error'));
      }
    });
  }

  /**
   * Setup connection handlers
   */
  private setupConnectionHandlers() {
    if (!this.io) return;

    this.io.on('connection', (socket: Socket) => {
      const authenticatedUserId = socket.data.userId as string;
      logger.info(`Socket connected: ${socket.id} user=${authenticatedUserId}`);
      socket.join(`user:${authenticatedUserId}`);
      this.connectedUsers.set(socket.id, {
        userId: authenticatedUserId,
        downloadIds: new Set(),
      });

      // Handle user joining
      socket.on('user:join', (userId: string) => {
        if (userId !== authenticatedUserId) {
          logger.warn(`Socket ${socket.id} attempted to join another user room`);
          return;
        }

        socket.join(`user:${userId}`);
        logger.info(`User ${userId} joined with socket ${socket.id}`);
      });

      // Handle subscribe to download updates
      socket.on('download:subscribe', async (downloadId: string) => {
        const socketUser = this.connectedUsers.get(socket.id);
        if (!socketUser) return;

        try {
          const download = await downloadService.getDownloadStatus(downloadId);

          if (!download || download.userId !== socketUser.userId) {
            logger.warn(`Socket ${socket.id} denied subscription to ${downloadId}`);
            socket.emit('download:error', {
              downloadId,
              error: 'Forbidden',
              timestamp: Date.now(),
            });
            return;
          }

          socketUser.downloadIds.add(downloadId);
          socket.join(`download:${downloadId}`);
          logger.info(`Subscribed to download ${downloadId}`);
        } catch (error) {
          logger.error(`Failed to subscribe socket ${socket.id} to ${downloadId}:`, error);
          socket.emit('download:error', {
            downloadId,
            error: 'Failed to subscribe to download updates',
            timestamp: Date.now(),
          });
        }
      });

      // Handle unsubscribe from download updates
      socket.on('download:unsubscribe', (downloadId: string) => {
        const socketUser = this.connectedUsers.get(socket.id);
        if (socketUser) {
          socketUser.downloadIds.delete(downloadId);
          socket.leave(`download:${downloadId}`);
          logger.info(`Unsubscribed from download ${downloadId}`);
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        this.connectedUsers.delete(socket.id);
        logger.info(`Socket disconnected: ${socket.id}`);
      });

      // Handle errors
      socket.on('error', (error) => {
        logger.error(`Socket error (${socket.id}):`, error);
      });
    });
  }

  /**
   * Emit download progress to connected clients
   */
  emitProgress(downloadId: string, progress: number, speed?: number, eta?: number) {
    if (!this.io) return;

    this.io.to(`download:${downloadId}`).emit('download:progress', {
      downloadId,
      progress,
      speed,
      eta,
      timestamp: Date.now(),
    });
  }

  /**
   * Emit download completion to connected clients
   */
  emitComplete(downloadId: string, downloadUrl: string, fileSize: number) {
    if (!this.io) return;

    this.io.to(`download:${downloadId}`).emit('download:completed', {
      downloadId,
      downloadUrl,
      fileSize,
      timestamp: Date.now(),
    });
  }

  /**
   * Emit download error to connected clients
   */
  emitError(downloadId: string, error: string) {
    if (!this.io) return;

    this.io.to(`download:${downloadId}`).emit('download:error', {
      downloadId,
      error,
      timestamp: Date.now(),
    });
  }

  /**
   * Emit download started event
   */
  emitStarted(downloadId: string, metadata: any) {
    if (!this.io) return;

    this.io.to(`download:${downloadId}`).emit('download:started', {
      downloadId,
      metadata,
      timestamp: Date.now(),
    });
  }

  /**
   * Broadcast to user's room
   */
  emitToUser(userId: string, event: string, data: any) {
    if (!this.io) return;

    this.io.to(`user:${userId}`).emit(event, {
      ...data,
      timestamp: Date.now(),
    });
  }

  /**
   * Broadcast to every connected authenticated client
   */
  emitToAll(event: string, data: any) {
    if (!this.io) return;

    this.io.emit(event, {
      ...data,
      timestamp: Date.now(),
    });
  }

  /**
   * Get connected user count
   */
  getConnectedUserCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Get Socket.IO instance
   */
  getIO(): SocketIOServer | null {
    return this.io;
  }
}

export const socketManager = new SocketManager();

export default socketManager;
