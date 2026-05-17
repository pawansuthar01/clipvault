/**
 * Socket.IO Client Service - Real-time download progress updates
 *
 * Production fixes:
 *   - reconnectionAttempts: Infinity → never gives up
 *   - Token refresh on reconnect → works after 1-hour Firebase expiry
 *   - Auto re-sync on reconnect → no missed 'completed' events
 */

import io, { Socket } from 'socket.io-client';
import { SOCKET_BASE_URL } from '@/config/runtime';

export interface DownloadProgressEvent {
  downloadId: string;
  progress: number;
  speed?: number;
  eta?: number;
  timestamp: number;
}

export interface DownloadCompletedEvent {
  downloadId: string;
  downloadUrl: string;
  fileSize: number;
  timestamp: number;
}

export interface DownloadErrorEvent {
  downloadId: string;
  error: string;
  timestamp: number;
}

export interface DownloadStartedEvent {
  downloadId: string;
  metadata: any;
  timestamp: number;
}

export interface NotificationEvent {
  id?: string;
  title: string;
  message: string;
  timestamp?: number;
  createdAt?: number;
  imageUrl?: string | null;
  sentBy?: string | null;
  targetUserId?: string | null;
}

type ProgressCallback = (event: DownloadProgressEvent) => void;
type CompletedCallback = (event: DownloadCompletedEvent) => void;
type ErrorCallback = (event: DownloadErrorEvent) => void;
type StartedCallback = (event: DownloadStartedEvent) => void;
type NotificationCallback = (event: NotificationEvent) => void;
type ReconnectCallback = () => void;

class SocketIOClient {
  private socket: Socket | null = null;
  private listeners = new Map<string, Set<(...args: any[]) => void>>();
  private socketUrl: string;
  private connected = false;
  private userId: string | null = null;
  private joinedUserId: string | null = null;
  private subscribedDownloads = new Set<string>();
  private joinedDownloadRooms = new Set<string>();

  /** Called to get a fresh Firebase token on reconnect */
  private tokenGetter: (() => Promise<string | null>) | null = null;
  /** Called when socket reconnects so the app can re-poll download status */
  private reconnectCallbacks = new Set<ReconnectCallback>();

  constructor(socketUrl: string = SOCKET_BASE_URL) {
    this.socketUrl = socketUrl;
  }

  /**
   * Set a function that returns a fresh Firebase ID token.
   * Called automatically on every reconnect to avoid 1-hour auth expiry.
   */
  setTokenGetter(getter: () => Promise<string | null>) {
    this.tokenGetter = getter;
  }

  /**
   * Register a callback to be called when the socket reconnects.
   * Used by useDownloadSync to re-poll download status after a disconnect.
   */
  onReconnect(callback: ReconnectCallback): () => void {
    this.reconnectCallbacks.add(callback);
    return () => this.reconnectCallbacks.delete(callback);
  }

  /**
   * Initialize socket connection with infinite reconnection.
   */
  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        if (this.socket?.connected) {
          resolve();
          return;
        }

        let settled = false;
        if (this.socket && !this.socket.connected) {
          this.socket.removeAllListeners();
          this.socket.disconnect();
        }

        this.socket = io(this.socketUrl, {
          auth: { token },
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 30_000,   // max 30s between retries
          reconnectionAttempts: Infinity,  // NEVER give up
          randomizationFactor: 0.5,
          transports: ['websocket', 'polling'],
        });

        // Re-attach all registered listeners to the new socket
        this.listeners.forEach((callbacks, event) => {
          callbacks.forEach((callback) => {
            this.socket?.on(event, callback);
          });
        });

        this.socket.on('connect', () => {
          console.log('[Socket] Connected:', this.socket?.id);
          this.connected = true;
          this.joinedUserId = null;
          this.joinedDownloadRooms.clear();

          if (this.userId) {
            this.socket?.emit('user:join', this.userId);
            this.joinedUserId = this.userId;
          }
          // Re-subscribe to all active downloads
          this.subscribedDownloads.forEach((downloadId) => {
            this.socket?.emit('download:subscribe', downloadId);
            this.joinedDownloadRooms.add(downloadId);
          });

          if (!settled) {
            settled = true;
            resolve();
          }
        });

        this.socket.on('connect_error', (error) => {
          console.warn('[Socket] Connection error:', error.message);
          if (!settled) {
            settled = true;
            reject(error);
          }
          // Socket.IO will automatically retry (reconnectionAttempts: Infinity)
        });

        this.socket.on('disconnect', (reason) => {
          console.warn('[Socket] Disconnected:', reason);
          this.connected = false;
          this.joinedUserId = null;
          this.joinedDownloadRooms.clear();
        });

        // On every reconnect: refresh auth token + notify app to re-poll
        this.socket.on('reconnect', async (attempt: number) => {
          console.log(`[Socket] Reconnected after ${attempt} attempt(s)`);

          // Refresh Firebase token before re-authenticating (fixes 1-hour expiry)
          if (this.tokenGetter) {
            try {
              const freshToken = await this.tokenGetter();
              if (freshToken && this.socket) {
                this.socket.auth = { token: freshToken };
              }
            } catch (err) {
              console.warn('[Socket] Token refresh failed on reconnect:', err);
            }
          }

          // Notify useDownloadSync to re-poll backend for any missed events
          this.reconnectCallbacks.forEach((cb) => {
            try {
              cb();
            } catch (e) {
              console.warn('[Socket] Reconnect callback error:', e);
            }
          });
        });

        this.socket.on('reconnect_attempt', (attempt: number) => {
          console.log(`[Socket] Reconnect attempt #${attempt}`);
        });

        this.socket.on('error', (error) => {
          console.error('[Socket] Error:', error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.connected = false;
      this.joinedUserId = null;
      this.joinedDownloadRooms.clear();
    }
  }

  /**
   * Join user room
   */
  joinUser(userId: string) {
    this.userId = userId;

    if (!this.connected || this.joinedUserId === userId) {
      return;
    }

    this.socket?.emit('user:join', userId);
    this.joinedUserId = userId;
  }

  /**
   * Subscribe to download progress
   */
  subscribeToDownload(downloadId: string) {
    this.subscribedDownloads.add(downloadId);

    if (!this.connected || this.joinedDownloadRooms.has(downloadId)) {
      return;
    }

    this.socket?.emit('download:subscribe', downloadId);
    this.joinedDownloadRooms.add(downloadId);
  }

  /**
   * Unsubscribe from download progress
   */
  unsubscribeFromDownload(downloadId: string) {
    this.subscribedDownloads.delete(downloadId);

    if (!this.connected) {
      this.joinedDownloadRooms.delete(downloadId);
      return;
    }

    if (this.joinedDownloadRooms.has(downloadId)) {
      this.socket?.emit('download:unsubscribe', downloadId);
      this.joinedDownloadRooms.delete(downloadId);
    }
  }

  onProgress(callback: ProgressCallback): () => void {
    this.on('download:progress', callback);
    return () => this.off('download:progress', callback);
  }

  onCompleted(callback: CompletedCallback): () => void {
    this.on('download:completed', callback);
    return () => this.off('download:completed', callback);
  }

  onError(callback: ErrorCallback): () => void {
    this.on('download:error', callback);
    return () => this.off('download:error', callback);
  }

  onStarted(callback: StartedCallback): () => void {
    this.on('download:started', callback);
    return () => this.off('download:started', callback);
  }

  onNotification(callback: NotificationCallback): () => void {
    this.on('notification:push', callback);
    return () => this.off('notification:push', callback);
  }

  private on(event: string, callback: (...args: any[]) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  private off(event: string, callback: (...args: any[]) => void) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(callback);
    }
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  isConnected(): boolean {
    return this.connected;
  }
}

const socketIOClient = new SocketIOClient(SOCKET_BASE_URL);
export default socketIOClient;
