import { Linking, NativeModules, Platform } from 'react-native';
import appConfig from '../../app.json';
import { API_BASE_URL } from '@/config/runtime';

type NativeBuildInfo = {
  packageName: string;
  versionName: string;
  versionCode: number;
};

type NativeUpdaterModule = {
  getBuildInfo?: () => Promise<NativeBuildInfo>;
  downloadAndInstall?: (downloadUrl: string, fileName: string) => Promise<boolean>;
};

export type AppUpdateInfo = {
  appName: string;
  platform: string;
  packageName: string;
  currentVersionName: string;
  currentVersionCode: number;
  latestVersionName: string;
  latestVersionCode: number;
  minSupportedVersionCode: number;
  updateAvailable: boolean;
  forceUpdate: boolean;
  apkReady: boolean;
  apkSizeBytes: number | null;
  apkSizeLabel: string;
  fileName: string;
  downloadUrl: string;
  landingUrl: string;
  releaseNotes: string[];
  checkedAt: string;
};

const nativeUpdater = NativeModules.AxrosAppUpdater as NativeUpdaterModule | undefined;
const expoConfig = (appConfig as any).expo || {};

function fallbackBuildInfo(): NativeBuildInfo {
  return {
    packageName: expoConfig.android?.package || 'com.axros.app',
    versionName: expoConfig.version || '1.0.0',
    versionCode: Number(expoConfig.android?.versionCode || 0),
  };
}

function queryString(params: Record<string, string | number>): string {
  return Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
}

class AppUpdateService {
  async getCurrentBuildInfo(): Promise<NativeBuildInfo> {
    if (Platform.OS === 'android' && nativeUpdater?.getBuildInfo) {
      try {
        return await nativeUpdater.getBuildInfo();
      } catch (error) {
        console.warn('Native build info unavailable:', error);
      }
    }

    return fallbackBuildInfo();
  }

  async checkForUpdate(): Promise<AppUpdateInfo | null> {
    const buildInfo = await this.getCurrentBuildInfo();
    const params = queryString({
      platform: Platform.OS,
      versionName: buildInfo.versionName,
      versionCode: buildInfo.versionCode,
      packageName: buildInfo.packageName,
    });

    const response = await fetch(`${API_BASE_URL}/app/update?${params}`, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Update check failed: HTTP ${response.status}`);
    }

    const payload = await response.json();
    const update = payload.data || payload;
    if (!update?.updateAvailable && !update?.forceUpdate) {
      return null;
    }

    return update as AppUpdateInfo;
  }

  async downloadAndInstall(update: AppUpdateInfo): Promise<void> {
    if (!update.downloadUrl) {
      throw new Error('Update download URL is missing.');
    }

    await Linking.openURL(update.downloadUrl || update.landingUrl);
  }
}

export const appUpdateService = new AppUpdateService();
export default appUpdateService;
