import { existsSync } from 'fs';
import { Request, Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import {
  APP_FORCE_UPDATE,
  APP_MIN_SUPPORTED_VERSION_CODE,
  APP_NAME,
  APP_PACKAGE_NAME,
  APP_VERSION,
  APP_VERSION_CODE,
  getAndroidApkPath,
  getApkSizeBytes,
  getApkSizeLabel,
} from '@/config/appRelease';

const router = Router();

function getPublicOrigin(req: Request): string {
  const configured =
    process.env.APP_PUBLIC_URL ||
    process.env.PUBLIC_BASE_URL ||
    process.env.BACKEND_PUBLIC_URL;

  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  return `${req.protocol}://${req.get('host')}`;
}

router.get(
  '/update',
  asyncHandler(async (req, res) => {
    const platform = String(req.query.platform || 'android').toLowerCase();
    const currentVersionCode = Number(req.query.versionCode || 0);
    const currentVersionName = String(req.query.versionName || '');
    const apkReady = existsSync(getAndroidApkPath());
    const updateAvailable =
      platform === 'android' && apkReady && currentVersionCode > 0
        ? currentVersionCode < APP_VERSION_CODE
        : false;
    const forceUpdate =
      platform === 'android' &&
      (APP_FORCE_UPDATE || currentVersionCode < APP_MIN_SUPPORTED_VERSION_CODE);
    const origin = getPublicOrigin(req);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: {
        appName: APP_NAME,
        platform,
        packageName: APP_PACKAGE_NAME,
        currentVersionName,
        currentVersionCode,
        latestVersionName: APP_VERSION,
        latestVersionCode: APP_VERSION_CODE,
        minSupportedVersionCode: APP_MIN_SUPPORTED_VERSION_CODE,
        updateAvailable,
        forceUpdate,
        apkReady,
        apkSizeBytes: getApkSizeBytes(),
        apkSizeLabel: getApkSizeLabel(),
        fileName: `${APP_NAME}-${APP_VERSION}.apk`,
        downloadUrl: `${origin}/download/android`,
        landingUrl: `${origin}/`,
        releaseNotes: [
          'Saved status now appears only after the file is actually on the phone',
          'Videos save into Movies/ClipVault so Gallery can find them',
          'Fixed repeated update prompt after installing the latest APK',
        ],
        checkedAt: new Date().toISOString(),
      },
    });
  })
);

export default router;
