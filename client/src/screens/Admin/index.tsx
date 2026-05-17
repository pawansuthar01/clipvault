import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { APP_BRAND_NAME } from '@/config/branding';
import { useAuthStore } from '@/stores/authStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { apiClient } from '@/services/apiClient';
import notificationService from '@/services/notificationService';
import { useToast } from '@/hooks/useToast';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';
import { BrandMark } from '@/components';

type AdminStats = {
  totalUsers: number;
  totalDownloads: number;
  completedDownloads: number;
  failedDownloads: number;
  successRate: string;
  averageDownloadSize: number;
};

type AdminQueue = {
  queue?: {
    waiting?: number;
    active?: number;
    completed?: number;
    failed?: number;
    delayed?: number;
  };
};

type AdminUser = {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  totalDownloads: number;
  completedDownloads: number;
  failedDownloads: number;
  activeDownloads: number;
};

type AdminControl = {
  maintenanceMode: boolean;
  notice: string;
  maxConcurrentDownloads: number;
};

type ExtractorStatus = {
  cookiesConfigured: boolean;
  cookieFileName?: string;
  sizeBytes?: number;
  updatedAt?: number | null;
  updatedBy?: string | null;
};

export const AdminScreen: React.FC = () => {
  const palette = useAppPalette();
  const toast = useToast();
  const setAppMode = useSettingsStore((state) => state.setAppMode);
  const signOut = useAuthStore((state) => state.signOut);
  const userProfile = useAuthStore((state) => state.userProfile);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [queue, setQueue] = useState<AdminQueue | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [control, setControl] = useState<AdminControl | null>(null);
  const [extractorStatus, setExtractorStatus] = useState<ExtractorStatus | null>(null);
  const [notice, setNotice] = useState('');
  const [notificationTitle, setNotificationTitle] = useState(`${APP_BRAND_NAME} update`);
  const [notificationMessage, setNotificationMessage] = useState('Downloads are ready.');
  const [notificationImage, setNotificationImage] = useState<{
    uri: string;
    name: string;
    dataUrl: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [cookiesUploading, setCookiesUploading] = useState(false);

  const loadAdminPanel = useCallback(async () => {
    setLoading(true);
    try {
      const [statsResponse, queueResponse, usersResponse, controlResponse, extractorResponse] = await Promise.all([
        apiClient.get<AdminStats>('/admin/stats'),
        apiClient.get<AdminQueue>('/admin/queue'),
        apiClient.get<{ users: AdminUser[]; total: number }>('/admin/users'),
        apiClient.get<AdminControl>('/admin/control'),
        apiClient.get<ExtractorStatus>('/admin/extractor'),
      ]);

      setStats(statsResponse.success && statsResponse.data ? statsResponse.data : null);
      setQueue(queueResponse.success && queueResponse.data ? queueResponse.data : null);
      setUsers(usersResponse.success && usersResponse.data?.users ? usersResponse.data.users : []);

      if (controlResponse.success && controlResponse.data) {
        setControl(controlResponse.data);
        setNotice(controlResponse.data.notice || '');
      } else {
        setControl(null);
        setNotice('');
      }

      setExtractorStatus(extractorResponse.success && extractorResponse.data ? extractorResponse.data : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminPanel().catch((error) => {
      toast.showError(error instanceof Error ? error.message : 'Admin panel failed to load');
    });
  }, [loadAdminPanel, toast]);

  const updateAdminControl = async (updates: Partial<AdminControl>) => {
    const response = await apiClient.put<AdminControl>('/admin/control', {
      maintenanceMode: updates.maintenanceMode ?? control?.maintenanceMode ?? false,
      notice: updates.notice ?? notice,
      maxConcurrentDownloads: updates.maxConcurrentDownloads ?? control?.maxConcurrentDownloads ?? 3,
    });

    if (response.success && response.data) {
      setControl(response.data);
      setNotice(response.data.notice || '');
      toast.showSuccess('Control updated');
    } else {
      toast.showError(response.error || 'Failed to update control');
    }
  };

  const pickNotificationImage = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      if (asset.size && asset.size > 4 * 1024 * 1024) {
        toast.showError('Image must be under 4 MB');
        return;
      }

      const mimeType = asset.mimeType || 'image/jpeg';
      if (!/^image\/(png|jpe?g|webp)$/i.test(mimeType)) {
        toast.showError('Use PNG, JPG, JPEG, or WEBP image');
        return;
      }

      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      setNotificationImage({
        uri: asset.uri,
        name: asset.name || 'notification-image',
        dataUrl: `data:${mimeType};base64,${base64}`,
      });
      toast.showSuccess('Image added');
    } catch (error) {
      toast.showError(error instanceof Error ? error.message : 'Failed to pick image');
    }
  };

  const sendAdminNotification = async () => {
    setSending(true);
    try {
      await notificationService.requestPermission();

      const response = await apiClient.post<{ success: boolean }>('/admin/notifications', {
        title: notificationTitle.trim(),
        message: notificationMessage.trim(),
        ...(notificationImage?.dataUrl ? { imageData: notificationImage.dataUrl } : {}),
      });

      if (response.success) {
        toast.showSuccess('Notification sent to users');
        setNotificationImage(null);
      } else {
        toast.showError(response.error || 'Failed to send notification');
      }
    } finally {
      setSending(false);
    }
  };

  const uploadExtractorCookies = async () => {
    setCookiesUploading(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/plain', 'application/octet-stream', '*/*'],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      if (asset.size && asset.size > 2 * 1024 * 1024) {
        toast.showError('cookies.txt must be under 2 MB');
        return;
      }

      const cookiesText = await FileSystem.readAsStringAsync(asset.uri);
      const firstLine = cookiesText.trimStart().split(/\r?\n/, 1)[0].trim().toLowerCase();

      if (firstLine !== '# netscape http cookie file' && firstLine !== '# http cookie file') {
        toast.showError('Upload Netscape cookies.txt');
        return;
      }

      const response = await apiClient.post<ExtractorStatus>('/admin/extractor/cookies', {
        cookiesText,
      });

      if (response.success && response.data) {
        setExtractorStatus(response.data);
        toast.showSuccess('Extractor cookies updated');
      } else {
        toast.showError(response.error || 'Failed to update cookies');
      }
    } finally {
      setCookiesUploading(false);
    }
  };

  const removeExtractorCookies = async () => {
    setCookiesUploading(true);
    try {
      const response = await apiClient.delete<ExtractorStatus>('/admin/extractor/cookies');
      if (response.success && response.data) {
        setExtractorStatus(response.data);
        toast.showSuccess('Extractor cookies removed');
      } else {
        toast.showError(response.error || 'Failed to remove cookies');
      }
    } finally {
      setCookiesUploading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { backgroundColor: palette.card, borderColor: palette.border }, shadows.sm]}>
        <View style={styles.headerLeft}>
          <BrandMark size={46} />
          <View style={styles.headerCopy}>
            <Text style={[styles.headerTitle, { color: palette.text }]}>Admin Control</Text>
            <Text style={[styles.headerSubtitle, { color: palette.muted }]} numberOfLines={1}>
              {userProfile?.email || 'Admin'}
            </Text>
          </View>
        </View>
        <Pressable
          style={[styles.modeButton, { backgroundColor: palette.pill }]}
          onPress={() => setAppMode('user')}
        >
          <Ionicons name="phone-portrait" size={16} color={colors.red} />
          <Text style={[styles.modeText, { color: palette.text }]}>User Side</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        <MetricCard label="Users" value={stats?.totalUsers ?? 0} />
        <MetricCard label="Downloads" value={stats?.totalDownloads ?? 0} />
        <MetricCard label="Completed" value={stats?.completedDownloads ?? 0} />
        <MetricCard label="Active Jobs" value={queue?.queue?.active ?? 0} />
      </View>

      <Pressable
        style={[styles.primaryButton, loading && styles.buttonDisabled]}
        disabled={loading}
        onPress={() => void loadAdminPanel()}
      >
        <Ionicons name="refresh" size={16} color="white" />
        <Text style={styles.primaryButtonText}>{loading ? 'Refreshing' : 'Refresh Admin Data'}</Text>
      </Pressable>

      {control && (
        <Panel title="Runtime Control">
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>Maintenance Mode</Text>
              <Text style={[styles.rowSubtitle, { color: palette.muted }]}>Pause new download jobs</Text>
            </View>
            <Switch
              value={control.maintenanceMode}
              onValueChange={(value) => void updateAdminControl({ maintenanceMode: value })}
              trackColor={{ false: palette.pill, true: `${colors.red}80` }}
              thumbColor={control.maintenanceMode ? colors.red : colors.textTertiary}
            />
          </View>

          <TextInput
            value={notice}
            onChangeText={setNotice}
            placeholder="Admin notice"
            placeholderTextColor={palette.muted}
            style={[styles.textInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.pill }]}
          />

          <View style={styles.inlineRow}>
            {[1, 2, 3, 5].map((num) => (
              <Pressable
                key={num}
                style={[
                  styles.smallButton,
                  { borderColor: palette.border },
                  control.maxConcurrentDownloads === num && styles.smallButtonActive,
                ]}
                onPress={() => void updateAdminControl({ maxConcurrentDownloads: num })}
              >
                <Text
                  style={[
                    styles.smallButtonText,
                    { color: control.maxConcurrentDownloads === num ? 'white' : palette.text },
                  ]}
                >
                  {num}
                </Text>
              </Pressable>
            ))}
            <Pressable
              style={[styles.smallButton, styles.smallButtonWide, { borderColor: palette.border }]}
              onPress={() => void updateAdminControl({ notice })}
            >
              <Text style={[styles.smallButtonText, { color: palette.text }]}>Save Notice</Text>
            </Pressable>
          </View>
        </Panel>
      )}

      <Panel title="Extractor Cookies">
        <View style={[styles.cookieStatus, { backgroundColor: palette.pill, borderColor: palette.border }]}>
          <View style={styles.cookieIcon}>
            <Ionicons
              name={extractorStatus?.cookiesConfigured ? 'key' : 'key-outline'}
              size={20}
              color={extractorStatus?.cookiesConfigured ? colors.green : colors.red}
            />
          </View>
          <View style={styles.cookieCopy}>
            <Text style={[styles.rowTitle, { color: palette.text }]}>
              {extractorStatus?.cookiesConfigured ? 'Cookies active' : 'Cookies missing'}
            </Text>
            <Text style={[styles.rowSubtitle, { color: palette.muted }]}>
              {extractorStatus?.cookiesConfigured
                ? `${extractorStatus.cookieFileName || 'cookies.txt'} · ${Math.round((extractorStatus.sizeBytes || 0) / 1024)} KB`
                : 'Upload YouTube/Instagram cookies.txt'}
            </Text>
          </View>
        </View>
        <View style={styles.inlineRow}>
          <Pressable
            style={[styles.smallButton, styles.smallButtonWide, styles.smallButtonActive]}
            disabled={cookiesUploading}
            onPress={() => void uploadExtractorCookies()}
          >
            <Text style={[styles.smallButtonText, { color: 'white' }]}>
              {cookiesUploading ? 'Updating' : 'Upload cookies.txt'}
            </Text>
          </Pressable>
          {extractorStatus?.cookiesConfigured ? (
            <Pressable
              style={[styles.smallButton, styles.smallButtonWide, { borderColor: palette.border }]}
              disabled={cookiesUploading}
              onPress={() => void removeExtractorCookies()}
            >
              <Text style={[styles.smallButtonText, { color: colors.red }]}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      </Panel>

      <Panel title="Push Notification">
        <TextInput
          value={notificationTitle}
          onChangeText={setNotificationTitle}
          placeholder="Title"
          placeholderTextColor={palette.muted}
          style={[styles.textInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.pill }]}
        />
        <TextInput
          value={notificationMessage}
          onChangeText={setNotificationMessage}
          placeholder="Message"
          placeholderTextColor={palette.muted}
          multiline
          style={[
            styles.textInput,
            styles.multilineInput,
            { color: palette.text, borderColor: palette.border, backgroundColor: palette.pill },
          ]}
        />
        <Pressable
          style={[styles.imagePicker, { backgroundColor: palette.pill, borderColor: palette.border }]}
          onPress={() => void pickNotificationImage()}
        >
          {notificationImage ? (
            <Image source={{ uri: notificationImage.uri }} style={styles.imagePreview} />
          ) : (
            <View style={[styles.imagePlaceholder, { backgroundColor: palette.card }]}>
              <Ionicons name="image-outline" size={22} color={colors.red} />
            </View>
          )}
          <View style={styles.imagePickerCopy}>
            <Text style={[styles.imagePickerTitle, { color: palette.text }]}>
              {notificationImage ? notificationImage.name : 'Upload notification image'}
            </Text>
            <Text style={[styles.imagePickerMeta, { color: palette.muted }]}>
              PNG, JPG, WEBP under 4 MB
            </Text>
          </View>
          {notificationImage ? (
            <Pressable
              style={styles.removeImageButton}
              onPress={(event) => {
                event.stopPropagation();
                setNotificationImage(null);
              }}
            >
              <Ionicons name="close-circle" size={20} color={colors.red} />
            </Pressable>
          ) : (
            <Ionicons name="add-circle" size={20} color={colors.red} />
          )}
        </Pressable>
        <Pressable
          style={[
            styles.primaryButton,
            (sending || !notificationTitle.trim() || !notificationMessage.trim()) && styles.buttonDisabled,
          ]}
          disabled={sending || !notificationTitle.trim() || !notificationMessage.trim()}
          onPress={() => void sendAdminNotification()}
        >
          <Ionicons name="send" size={16} color="white" />
          <Text style={styles.primaryButtonText}>{sending ? 'Sending' : 'Send to All Users'}</Text>
        </Pressable>
      </Panel>

      <Panel title="Users">
        {users.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.muted }]}>No users found</Text>
        ) : (
          users.slice(0, 20).map((adminUser) => (
            <View key={adminUser.uid} style={[styles.userRow, { borderColor: palette.border }]}>
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: palette.text }]} numberOfLines={1}>
                  {adminUser.displayName || adminUser.email || adminUser.uid}
                </Text>
                <Text style={[styles.userMeta, { color: palette.muted }]} numberOfLines={1}>
                  {adminUser.email || adminUser.uid}
                </Text>
              </View>
              <View style={styles.userCounts}>
                <Text style={[styles.userCount, { color: palette.text }]}>{adminUser.totalDownloads}</Text>
                <Text style={[styles.userCountLabel, { color: palette.muted }]}>downloads</Text>
              </View>
            </View>
          ))
        )}
      </Panel>

      <Pressable
        style={[styles.signOutButton, { backgroundColor: palette.pill }]}
        onPress={() => void signOut()}
      >
        <Ionicons name="log-out-outline" size={17} color={colors.red} />
        <Text style={[styles.signOutText, { color: palette.text }]}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
};

const MetricCard: React.FC<{ label: string; value: number | string }> = ({ label, value }) => {
  const palette = useAppPalette();

  return (
    <View style={[styles.metricCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.metricValue, { color: palette.text }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: palette.muted }]}>{label}</Text>
    </View>
  );
};

const Panel: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const palette = useAppPalette();

  return (
    <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.panelTitle, { color: palette.text }]}>{title}</Text>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  header: {
    borderWidth: 1,
    borderRadius: borderRadius.xxl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.black as any,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
  },
  modeButton: {
    minHeight: 38,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  modeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    width: '47%',
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.xs,
  },
  metricValue: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.black as any,
  },
  metricLabel: {
    marginTop: spacing.xs,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    textTransform: 'uppercase',
  },
  panel: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.xs,
  },
  panelTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.black as any,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchCopy: {
    flex: 1,
  },
  rowTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  rowSubtitle: {
    marginTop: 2,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.sm,
    minHeight: 44,
  },
  multilineInput: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  imagePicker: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    minHeight: 72,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  imagePreview: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
  },
  imagePlaceholder: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePickerCopy: {
    flex: 1,
    minWidth: 0,
  },
  cookieStatus: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    minHeight: 62,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cookieIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cookieCopy: {
    flex: 1,
    minWidth: 0,
  },
  imagePickerTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  imagePickerMeta: {
    marginTop: 2,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  removeImageButton: {
    padding: spacing.xs,
  },
  inlineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  smallButton: {
    minWidth: 42,
    minHeight: 38,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  smallButtonWide: {
    minWidth: 112,
  },
  smallButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  smallButtonText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  primaryButton: {
    minHeight: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  emptyText: {
    fontSize: typography.size.sm,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  userMeta: {
    fontSize: typography.size.xs,
    marginTop: 2,
  },
  userCounts: {
    alignItems: 'flex-end',
  },
  userCount: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold as any,
  },
  userCountLabel: {
    fontSize: typography.size.xs,
  },
  signOutButton: {
    minHeight: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  signOutText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
});
