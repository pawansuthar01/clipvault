import { Router } from 'express';
import path from 'path';
import { asyncHandler } from '@/middleware/errorHandler';
import { validateInput, downloadIdSchema } from '@/validations/schemas';
import downloadService from '@/services/downloadService';
import { getEnv } from '@/config/env';

const router = Router();

router.get(
  '/:downloadId',
  asyncHandler(async (req, res) => {
    const { downloadId } = validateInput(downloadIdSchema, {
      downloadId: req.params.downloadId,
    });
    const token = typeof req.query.token === 'string' ? req.query.token : '';

    const download = await downloadService.getDownloadStatus(downloadId);

    if (!download || download.status !== 'completed' || !download.storagePath) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    if (!download.downloadToken || token !== download.downloadToken) {
      res.status(403).json({ error: 'Invalid download token' });
      return;
    }

    const uploadsRoot = path.resolve(getEnv().uploadsDir);
    const filePath = path.resolve(download.storagePath);

    if (!filePath.startsWith(`${uploadsRoot}${path.sep}`)) {
      res.status(403).json({ error: 'Invalid file path' });
      return;
    }

    res.download(filePath, download.fileName || path.basename(filePath));
  })
);

export default router;
