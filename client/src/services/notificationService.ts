import { NativeModules, Platform } from 'react-native';

type NativeNotificationModule = {
  getPermissionStatus?: () => Promise<'granted' | 'denied'>;
  requestPermission?: () => Promise<boolean>;
  showNotification?: (title: string, message: string, imageUrl: string) => Promise<boolean>;
  showDownloadProgress?: (
    downloadId: string,
    title: string,
    progress: number,
    message: string
  ) => Promise<boolean>;
  showDownloadComplete?: (downloadId: string, title: string, message: string) => Promise<boolean>;
  showDownloadFailed?: (downloadId: string, title: string, message: string) => Promise<boolean>;
};

const nativeNotifications: NativeNotificationModule | undefined =
  NativeModules.AxrosLocalNotifications;

class NotificationService {
  isAvailable(): boolean {
    return this.isSupported();
  }

  async getPermissionStatus(): Promise<'granted' | 'denied' | 'unsupported'> {
    if (!this.isSupported() || !nativeNotifications?.getPermissionStatus) {
      return 'unsupported';
    }

    return nativeNotifications.getPermissionStatus();
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported() || !nativeNotifications?.requestPermission) {
      return false;
    }

    try {
      return await nativeNotifications.requestPermission();
    } catch (error) {
      console.warn('Notification permission request failed:', error);
      return false;
    }
  }

  async showNotification(title: string, message: string, imageUrl = ''): Promise<boolean> {
    if (!this.isSupported() || !nativeNotifications?.showNotification) {
      return false;
    }

    try {
      const status = await this.getPermissionStatus();
      const granted = status === 'granted' || await this.requestPermission();
      if (!granted) {
        return false;
      }

      return await nativeNotifications.showNotification(
        title.trim() || 'ClipVault',
        message.trim() || 'New notification',
        imageUrl.trim()
      );
    } catch (error) {
      console.warn('Failed to show local notification:', error);
      return false;
    }
  }

  async showDownloadProgress(
    downloadId: string,
    title: string,
    progress: number,
    message: string
  ): Promise<boolean> {
    if (!this.isSupported() || !nativeNotifications?.showDownloadProgress) {
      return false;
    }

    try {
      const granted = await this.ensurePermission();
      if (!granted) return false;

      return await nativeNotifications.showDownloadProgress(
        downloadId,
        title.trim() || 'Downloading media',
        Math.max(0, Math.min(100, progress)),
        message.trim() || 'Download in progress'
      );
    } catch (error) {
      console.warn('Failed to show download progress notification:', error);
      return false;
    }
  }

  async showDownloadComplete(downloadId: string, title: string, message: string): Promise<boolean> {
    if (!this.isSupported() || !nativeNotifications?.showDownloadComplete) {
      return this.showNotification(title, message);
    }

    try {
      const granted = await this.ensurePermission();
      if (!granted) return false;
      return await nativeNotifications.showDownloadComplete(downloadId, title, message);
    } catch (error) {
      console.warn('Failed to show download complete notification:', error);
      return false;
    }
  }

  async showDownloadFailed(downloadId: string, title: string, message: string): Promise<boolean> {
    if (!this.isSupported() || !nativeNotifications?.showDownloadFailed) {
      return this.showNotification(title, message);
    }

    try {
      const granted = await this.ensurePermission();
      if (!granted) return false;
      return await nativeNotifications.showDownloadFailed(downloadId, title, message);
    } catch (error) {
      console.warn('Failed to show download failed notification:', error);
      return false;
    }
  }

  private isSupported(): boolean {
    return Platform.OS === 'android' && !!nativeNotifications;
  }

  private async ensurePermission(): Promise<boolean> {
    const status = await this.getPermissionStatus();
    return status === 'granted' || await this.requestPermission();
  }
}

export const notificationService = new NotificationService();
export default notificationService;
