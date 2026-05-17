import { statSync } from 'fs';
import path from 'path';

export const APP_NAME = process.env.APP_NAME || 'ClipVault';
export const APP_VERSION = process.env.APP_LATEST_ANDROID_VERSION || '1.0.4';
export const APP_VERSION_CODE = Number(process.env.APP_LATEST_ANDROID_VERSION_CODE || 5);
export const APP_PACKAGE_NAME = process.env.APP_PACKAGE_NAME || 'com.axros.app';
export const APP_FORCE_UPDATE = process.env.APP_FORCE_UPDATE === 'true';
export const APP_MIN_SUPPORTED_VERSION_CODE = Number(
  process.env.APP_MIN_SUPPORTED_ANDROID_VERSION_CODE || 1
);
export const SUPPORT_URL =
  process.env.APP_SUPPORT_URL ||
  'https://wa.me/918619218048?text=ClipVault%20iOS%20build%20please';

const DEFAULT_ANDROID_APK_PATH = path.resolve(
  process.cwd(),
  '..',
  'client',
  'android',
  'app',
  'build',
  'outputs',
  'apk',
  'release',
  'app-release.apk'
);

export function getAndroidApkPath(): string {
  return process.env.ANDROID_APK_PATH
    ? path.resolve(process.env.ANDROID_APK_PATH)
    : DEFAULT_ANDROID_APK_PATH;
}

export function getApkSizeBytes(): number | null {
  try {
    return statSync(getAndroidApkPath()).size;
  } catch {
    return null;
  }
}

export function getApkSizeLabel(): string {
  const bytes = getApkSizeBytes();
  if (!bytes) {
    return 'APK';
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
