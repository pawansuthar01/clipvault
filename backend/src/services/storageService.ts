/**
 * Local file storage service.
 * Firebase Storage is intentionally not used; Firebase remains for Auth/FCM only.
 */

import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { getEnv } from '@/config/env';
import { getDownloadsCollection } from '@/config/mongo';
import { logger } from '@/utils/logger';

export interface UploadResult {
  downloadId: string;
  fileName: string;
  downloadUrl: string;
  fileSize: number;
  uploadedAt: number;
  storagePath: string;
  downloadToken: string;
}

export class NonRetryableStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NonRetryableStorageError';
  }
}

class StorageService {
  private uploadsDir = getEnv().uploadsDir;

  async uploadFile(
    downloadId: string,
    userId: string,
    filePath: string,
    fileName: string
  ): Promise<UploadResult> {
    const fileStats = await fs.stat(filePath);
    const fileSize = fileStats.size;

    if (fileSize <= 0) {
      throw new NonRetryableStorageError('Cannot store an empty file');
    }

    if (!this.isSupportedFile(fileName)) {
      throw new NonRetryableStorageError(`Unsupported output file extension: ${path.extname(fileName)}`);
    }

    const safeFileName = path.basename(fileName);
    const targetDir = path.join(this.uploadsDir, userId, downloadId);
    const storagePath = path.join(targetDir, safeFileName);
    const downloadToken = randomBytes(32).toString('hex');
    const downloadUrl = `${getEnv().backendPublicUrl}/api/files/${downloadId}?token=${downloadToken}`;

    await fs.mkdir(targetDir, { recursive: true });
    await fs.copyFile(filePath, storagePath);

    logger.info(`Stored completed file locally: ${storagePath} (${fileSize} bytes)`);

    return {
      downloadId,
      fileName: safeFileName,
      downloadUrl,
      fileSize,
      uploadedAt: Date.now(),
      storagePath,
      downloadToken,
    };
  }

  async saveUploadRecord(downloadId: string, uploadResult: UploadResult): Promise<void> {
    await getDownloadsCollection().updateOne(
      { downloadId },
      {
        $set: {
          downloadUrl: uploadResult.downloadUrl,
          uploadedAt: uploadResult.uploadedAt,
          storagePath: uploadResult.storagePath,
          fileName: uploadResult.fileName,
          fileSize: uploadResult.fileSize,
          downloadToken: uploadResult.downloadToken,
          updatedAt: Date.now(),
        },
      }
    );

    logger.info(`Upload record saved in MongoDB: ${downloadId}`);
  }

  async deleteFile(storagePath: string): Promise<void> {
    try {
      await fs.unlink(storagePath);
      logger.info(`File deleted: ${storagePath}`);
    } catch (error) {
      logger.warn(`Failed to delete local file ${storagePath}:`, error);
    }
  }

  async getFileMetadata(storagePath: string) {
    const stats = await fs.stat(storagePath);
    return {
      size: stats.size,
      modifiedAt: stats.mtimeMs,
    };
  }

  private isSupportedFile(fileName: string): boolean {
    return [
      '.mp4',
      '.webm',
      '.mkv',
      '.mov',
      '.avi',
      '.mp3',
      '.m4a',
      '.aac',
      '.wav',
      '.flac',
    ].includes(path.extname(fileName).toLowerCase());
  }
}

export const storageService = new StorageService();

export default storageService;
