/**
 * Type Definitions
 */

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt: number;
}

export interface Download {
  downloadId: string;
  userId: string;
  mediaUrl: string;
  platform: string;
  title: string;
  thumbnail: string;
  quality: string;
  format: string;
  audioOnly: boolean;
  status: 'queued' | 'downloading' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  fileSize?: number;
  filePath?: string;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface DownloadProgress {
  downloadId: string;
  progress: number;
  speed?: number;
  eta?: number;
  status: string;
}

export interface MediaQuality {
  id: string;
  label: string;
  resolution: string;
  fps: number;
}
