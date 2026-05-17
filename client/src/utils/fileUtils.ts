/**
 * File system utilities for file operations in React Native
 * Uses expo-file-system for cross-platform file handling
 */

import type { DocumentPickerAsset } from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

export interface FileInfo {
  name: string;
  size: number;
  mimeType?: string;
  path?: string;
  modifiedAt?: number;
}

export interface DirectoryInfo {
  path: string;
  files: FileInfo[];
  totalSize: number;
}

/**
 * File system utilities using expo-file-system
 */
export const fileUtils = {
  /**
   * Get file size in human readable format
   */
  getFileSizeLabel: (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';

    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i];
  },

  /**
   * Validate file size
   */
  isFileSizeValid: (bytes: number, maxMB: number = 500): boolean => {
    return bytes <= maxMB * 1024 * 1024;
  },

  /**
   * Get file extension
   */
  getFileExtension: (filename: string): string => {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  },

  /**
   * Remove file extension from filename
   */
  removeExtension: (filename: string): string => {
    const lastDot = filename.lastIndexOf('.');
    return lastDot === -1 ? filename : filename.substring(0, lastDot);
  },

  /**
   * Generate unique filename
   */
  generateUniqueFilename: (baseName: string, extension: string = ''): string => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const ext = extension ? `.${extension}` : '';
    return `${baseName}_${timestamp}_${random}${ext}`;
  },

  /**
   * Check if file exists (Note: In React Native, you'd use FileSystem API)
   */
  validateFilename: (filename: string): boolean => {
    // Check for invalid characters
    const invalidChars = /[<>:"/\\|?*\x00-\x1f]/g;
    return !invalidChars.test(filename) && filename.length > 0 && filename.length <= 255;
  },

  /**
   * Sanitize filename
   */
  sanitizeFilename: (filename: string): string => {
    return filename
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
      .replace(/\s+/g, '_')
      .replace(/\.+$/, '')
      .substring(0, 255);
  },

  /**
   * Get MIME type from file extension
   */
  getMimeType: (filename: string): string => {
    const ext = fileUtils.getFileExtension(filename).toLowerCase();
    const mimeTypes: Record<string, string> = {
      'mp4': 'video/mp4',
      'mkv': 'video/x-matroska',
      'webm': 'video/webm',
      'avi': 'video/x-msvideo',
      'mov': 'video/quicktime',
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'aac': 'audio/aac',
      'flac': 'audio/flac',
      'm4a': 'audio/mp4',
      'pdf': 'application/pdf',
      'zip': 'application/zip',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'txt': 'text/plain',
      'json': 'application/json',
    };

    return mimeTypes[ext] || 'application/octet-stream';
  },

  /**
   * Check if file type is video
   */
  isVideoFile: (filename: string): boolean => {
    const videoExtensions = ['mp4', 'mkv', 'webm', 'avi', 'mov', 'flv', 'm3u8'];
    const ext = fileUtils.getFileExtension(filename).toLowerCase();
    return videoExtensions.includes(ext);
  },

  /**
   * Check if file type is audio
   */
  isAudioFile: (filename: string): boolean => {
    const audioExtensions = ['mp3', 'wav', 'aac', 'flac', 'm4a', 'opus', 'wma'];
    const ext = fileUtils.getFileExtension(filename).toLowerCase();
    return audioExtensions.includes(ext);
  },

  /**
   * Get download filename from URL
   */
  getDownloadFilename: (url: string, defaultName: string = 'download'): string => {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1);
      
      if (filename) {
        // Remove query parameters
        return filename.split('?')[0];
      }
    } catch {
      // Invalid URL
    }

    return defaultName;
  },

  /**
   * Create download path suggestions
   */
  getDownloadPath: (type: 'video' | 'audio' = 'video'): string => {
    // This would typically use DocumentDirectory or another suitable location
    // Adjust based on your app's actual requirements
    const folderName = type === 'video' ? 'Videos' : 'Audio';
    return `Downloads/${folderName}`;
  },

  /**
   * Format file path for display
   */
  formatFilePath: (fullPath: string): string => {
    const parts = fullPath.split('/');
    if (parts.length > 3) {
      return `.../${parts.slice(-2).join('/')}`;
    }
    return fullPath;
  },

  /**
   * Check if storage is low
   */
  isStorageLow: (availableSpace: number, thresholdMB: number = 100): boolean => {
    return availableSpace < thresholdMB * 1024 * 1024;
  },

  /**
   * Calculate directory size recursively (Note: Implementation depends on FileSystem API)
   */
  calculateDirectorySize: (files: FileInfo[]): number => {
    return files.reduce((total, file) => total + file.size, 0);
  },

  /**
   * Parse file size string to bytes
   */
  parseFileSize: (sizeString: string): number => {
    const units: Record<string, number> = {
      'B': 1,
      'KB': 1024,
      'MB': 1024 * 1024,
      'GB': 1024 * 1024 * 1024,
      'TB': 1024 * 1024 * 1024 * 1024,
    };

    const match = sizeString.toUpperCase().match(/^([\d.]+)\s*([A-Z]+)$/);
    if (!match) return 0;

    const value = parseFloat(match[1]);
    const unit = match[2];
    return value * (units[unit] || 1);
  },

  /**
   * Get file category
   */
  getFileCategory: (filename: string): 'video' | 'audio' | 'document' | 'image' | 'other' => {
    if (fileUtils.isVideoFile(filename)) return 'video';
    if (fileUtils.isAudioFile(filename)) return 'audio';

    const ext = fileUtils.getFileExtension(filename).toLowerCase();
    const documentExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'ppt', 'pptx'];
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];

    if (documentExtensions.includes(ext)) return 'document';
    if (imageExtensions.includes(ext)) return 'image';

    return 'other';
  },

  /**
   * Sort files by name, date, or size
   */
  sortFiles: (
    files: FileInfo[],
    sortBy: 'name' | 'size' | 'date' = 'name',
    ascending: boolean = true
  ): FileInfo[] => {
    const sorted = [...files];

    sorted.sort((a, b) => {
      let comparison = 0;

      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'size') {
        comparison = a.size - b.size;
      } else if (sortBy === 'date') {
        comparison = (a.modifiedAt || 0) - (b.modifiedAt || 0);
      }

      return ascending ? comparison : -comparison;
    });

    return sorted;
  },

  /**
   * Filter files by type
   */
  filterFilesByType: (files: FileInfo[], type: 'video' | 'audio' | 'document' | 'image'): FileInfo[] => {
    return files.filter(file => fileUtils.getFileCategory(file.name) === type);
  },

  /**
   * Create file backup name
   */
  createBackupName: (filename: string): string => {
    const ext = fileUtils.getFileExtension(filename);
    const baseName = fileUtils.removeExtension(filename);
    const date = new Date().toISOString().split('T')[0];
    return `${baseName}_backup_${date}.${ext}`;
  },
};

/**
 * Download path management
 */
export const downloadPaths = {
  /**
   * Get default downloads directory
   */
  getDefaultDownloadDir: (): string => {
    // This uses a platform-specific approach
    // Adjust based on your actual FileSystem setup
    return 'Downloads';
  },

  /**
   * Get video downloads directory
   */
  getVideoDir: (): string => {
    return 'Downloads/Videos';
  },

  /**
   * Get audio downloads directory
   */
  getAudioDir: (): string => {
    return 'Downloads/Audio';
  },

  /**
   * Full path for downloaded file
   */
  getFullPath: (directory: string, filename: string): string => {
    return `${directory}/${filename}`;
  },

  /**
   * Create path if needed (platform-specific)
   */
  ensureDirectory: async (path: string): Promise<void> => {
    await FileSystem.makeDirectoryAsync(path, { intermediates: true }).catch((error) => {
      if (!String(error?.message || error).toLowerCase().includes('already exists')) {
        throw error;
      }
    });
  },
};
