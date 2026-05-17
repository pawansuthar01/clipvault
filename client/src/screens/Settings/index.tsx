/**
 * SettingsScreen - App preferences and configuration
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Pressable,
  Linking,
  Platform,
  useColorScheme,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useSettingsStore } from '../../stores/settingsStore';
import { useDownloadsStore } from '../../stores/downloadsStore';
import { useSavedStore } from '../../stores/savedStore';
import { useAuthStore } from '../../stores/authStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useToast } from '../../hooks/useToast';
import { useConfirm } from '../../providers';
import notificationService from '../../services/notificationService';
import { API_BASE_URL, SOCKET_BASE_URL } from '../../config/runtime';
import { APP_BRAND_NAME } from '../../config/branding';
import { isAdminEmail } from '../../config/admin';
import { BrandMark } from '../../components/BrandMark';
import appConfig from '../../../app.json';

type ThemeOption = 'light' | 'dark' | 'auto';
type Palette = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  pill: string;
};

const expoConfig = (appConfig as any).expo || {};
const APP_VERSION_LABEL = expoConfig.version || '1.0.0';
const APP_BUILD_LABEL = String(expoConfig.android?.versionCode || '');

const SettingRow: React.FC<{
  icon: string;
  label: string;
  value?: string;
  toggle?: boolean;
  onToggle?: (value: boolean) => void;
  onPress?: () => void;
  palette: Palette;
  size?: number;
}> = ({ icon, label, value, toggle, onToggle, onPress, palette, size = 18 }) => (
  <Pressable
    style={[styles.settingRow, { backgroundColor: palette.surface, borderColor: palette.border }, shadows.xs]}
    onPress={onPress}
  >
    <View style={styles.settingLeft}>
      <View style={[styles.settingIconBox, { backgroundColor: palette.pill }]}>
        <Ionicons name={icon as any} size={size} color={colors.accent} />
      </View>
      <Text style={[styles.settingLabel, { color: palette.text }]}>{label}</Text>
    </View>
    {toggle !== undefined ? (
      <Switch
        value={toggle}
        onValueChange={onToggle}
        trackColor={{ false: palette.pill, true: `${colors.accent}80` }}
        thumbColor={toggle ? colors.accent : colors.textTertiary}
      />
    ) : (
      <View style={styles.settingRight}>
        {value && <Text style={[styles.settingValue, { color: palette.muted }]}>{value}</Text>}
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </View>
    )}
  </Pressable>
);

const SectionTitle: React.FC<{ title: string; icon: string; palette: Palette }> = ({ title, icon, palette }) => (
  <View style={styles.sectionTitleContainer}>
    <Ionicons name={icon as any} size={18} color={colors.accent} />
    <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>
  </View>
);

export const SettingsScreen: React.FC = () => {
  const settings = useSettingsStore();
  const { downloads } = useDownloadsStore();
  const { items: savedItems } = useSavedStore();
  const userProfile = useAuthStore((state) => state.userProfile);
  const signOut = useAuthStore((state) => state.signOut);
  const resetOnboarding = useOnboardingStore((state) => state.resetOnboarding);
  const toast = useToast();
  const confirm = useConfirm();
  const systemColorScheme = useColorScheme();
  const isAdmin = isAdminEmail(userProfile?.email);
  const showDeveloperSection = __DEV__;
  const isDark = settings.theme === 'dark' || (settings.theme === 'auto' && systemColorScheme === 'dark');
  const palette: Palette = {
    bg: isDark ? '#0B0E13' : colors.bgPrimary,
    surface: isDark ? '#151A22' : 'white',
    text: isDark ? '#F5F7FA' : colors.textPrimary,
    muted: isDark ? '#AAB2BF' : colors.textSecondary,
    border: isDark ? 'rgba(255,255,255,0.10)' : colors.borderLight,
    pill: isDark ? '#252C36' : colors.pillBg,
  };

  // Calculate stats
  const stats = useMemo(() => {
    const totalDownloads = downloads.length;
    const totalDownloadedBytes = downloads
      .filter((d) => d.status === 'completed' && d.fileSize)
      .reduce((sum, d) => sum + (d.fileSize || 0), 0);

    return {
      totalDownloads,
      totalBytes: totalDownloadedBytes,
      savedItems: savedItems.length,
    };
  }, [downloads, savedItems]);

  const handleClearCache = () => {
    confirm.showConfirm({
      title: 'Clear Cache',
      message: 'This will clear thumbnails and temporary files.',
      confirmText: 'Clear',
      destructive: true,
      onConfirm: async () => {
        try {
          if (FileSystem.cacheDirectory) {
            await FileSystem.deleteAsync(FileSystem.cacheDirectory, { idempotent: true });
            await FileSystem.makeDirectoryAsync(FileSystem.cacheDirectory, { intermediates: true }).catch(() => {});
          }
          toast.showSuccess('Cache cleared');
        } catch (error) {
          toast.showError(error instanceof Error ? error.message : 'Failed to clear cache');
        }
      },
    });
  };

  const handleResetApp = () => {
    confirm.showConfirm({
      title: 'Reset to Defaults',
      message: 'This will reset all settings to default values.',
      confirmText: 'Reset',
      destructive: true,
      onConfirm: () => {
        settings.resetSettings();
        toast.showSuccess('Settings reset to defaults');
      },
    });
  };

  const handleNotificationToggle = async (enabled: boolean) => {
    if (!enabled) {
      settings.setNotifications(false);
      toast.showInfo('Notifications disabled');
      return;
    }

    if (!notificationService.isAvailable()) {
      settings.setNotifications(true);
      toast.showWarning('System notifications need one Android rebuild.');
      return;
    }

    const granted = await notificationService.requestPermission();
    if (!granted) {
      settings.setNotifications(false);
      toast.showError('Notification permission was not granted');
      return;
    }

    settings.setNotifications(true);
    toast.showSuccess('Notifications enabled');
    void notificationService.showNotification(
      `${APP_BRAND_NAME} notifications enabled`,
      'Download and admin alerts will appear on this device.'
    );
  };

  const openUrl = async (url: string, fallback?: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      if (fallback) {
        await Linking.openURL(fallback);
      } else {
        toast.showError('Could not open link');
      }
    }
  };

  const copyDebugInfo = async () => {
    const debugInfo = [
      `API: ${API_BASE_URL}`,
      `Socket: ${SOCKET_BASE_URL}`,
      `Platform: ${Platform.OS}`,
      `Theme: ${settings.theme}`,
      `Auto-save: ${settings.autoDownload ? 'on' : 'off'}`,
      `User: ${userProfile?.email || 'unknown'}`,
    ].join('\n');

    await Clipboard.setStringAsync(debugInfo);
    toast.showSuccess('Debug info copied');
  };

  const handleSignOut = () => {
    confirm.showConfirm({
      title: 'Sign Out',
      message: 'You will need to sign in again before downloading.',
      confirmText: 'Sign Out',
      destructive: true,
      onConfirm: async () => {
        try {
          await signOut();
        } catch (error) {
          toast.showError(error instanceof Error ? error.message : 'Sign out failed');
        }
      },
    });
  };

  const handleReplayOnboarding = () => {
    confirm.showConfirm({
      title: 'Show Onboarding',
      message: 'The intro screens will appear again.',
      confirmText: 'Show',
      onConfirm: () => {
        resetOnboarding();
      },
    });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: palette.surface, borderColor: palette.border }, shadows.sm]}>
        <Text style={[styles.headerTitle, { color: palette.text }]}>Settings</Text>
        <Text style={[styles.headerSubtitle, { color: palette.muted }]}>Customize your experience</Text>
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <SectionTitle title="Account" icon="person-circle" palette={palette} />

        <SettingRow
          icon="mail"
          label={userProfile?.displayName || userProfile?.email || 'Signed in'}
          value={userProfile?.email || undefined}
          palette={palette}
        />

        <SettingRow
          icon="log-out-outline"
          label="Sign Out"
          onPress={handleSignOut}
          palette={palette}
        />

        {isAdmin && (
          <SettingRow
            icon="shield-checkmark"
            label="Switch to Admin Panel"
            onPress={() => settings.setAppMode('admin')}
            palette={palette}
          />
        )}
      </View>

      {/* Appearance Section */}
      <View style={styles.section}>
        <SectionTitle title="Appearance" icon="color-palette-outline" palette={palette} />

        <View style={styles.settingGroup}>
          {(['light', 'dark', 'auto'] as ThemeOption[]).map((themeOption) => (
            <Pressable
              key={themeOption}
              style={[
                styles.optionButton,
                { backgroundColor: palette.surface, borderColor: palette.border },
                settings.theme === themeOption && styles.optionButtonActive,
              ]}
              onPress={() => settings.setTheme(themeOption)}
            >
              <Ionicons
                name={
                  themeOption === 'light'
                    ? 'sunny'
                    : themeOption === 'dark'
                    ? 'moon'
                    : 'contrast'
                }
                size={16}
                color={
                  settings.theme === themeOption ? 'white' : palette.muted
                }
              />
              <Text style={[
                styles.optionText,
                { color: palette.text },
                settings.theme === themeOption && styles.optionTextActive,
              ]}>
                {themeOption.charAt(0).toUpperCase() + themeOption.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Downloads Section */}
      <View style={styles.section}>
        <SectionTitle title="Downloads" icon="download" palette={palette} />

        <SettingRow
          icon="flash"
          label="Auto-Save Completed Files"
          toggle={settings.autoDownload}
          onToggle={(val) => settings.setAutoDownload(val)}
          palette={palette}
        />

        <SettingRow
          icon="notifications"
          label="Download Notifications"
          toggle={settings.notifications}
          onToggle={(val) => void handleNotificationToggle(val)}
          palette={palette}
        />
      </View>

      {/* Storage Section */}
      <View style={styles.section}>
        <SectionTitle title="Storage" icon="folder" palette={palette} />

        <SettingRow
          icon="information-circle"
          label={`Downloads: ${stats.totalDownloads}`}
          value={formatBytes(stats.totalBytes)}
          palette={palette}
        />

        <SettingRow
          icon="trash-outline"
          label="Clear Cache"
          onPress={handleClearCache}
          palette={palette}
        />
      </View>

      {/* Content Section */}
      <View style={styles.section}>
        <SectionTitle title="Content" icon="bookmark" palette={palette} />

        <SettingRow
          icon="heart"
          label={`Saved Items: ${stats.savedItems}`}
          value={`${stats.savedItems}`}
          palette={palette}
        />
      </View>

      {/* Performance Section */}
      <View style={styles.section}>
        <SectionTitle title="Performance" icon="speedometer" palette={palette} />

        <View style={styles.settingGroup}>
          <Text style={[styles.groupLabel, { color: palette.muted }]}>Concurrent Downloads</Text>
          <View style={styles.concurrentRow}>
            {[1, 2, 3].map((num) => (
              <Pressable
                key={num}
                style={[
                  styles.concurrentButton,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                  settings.maxConcurrentDownloads === num && styles.concurrentButtonActive,
                ]}
                onPress={() => {
                  settings.setMaxConcurrentDownloads(num as 1 | 2 | 3);
                  toast.showSuccess(`Max ${num} concurrent downloads`);
                }}
              >
                <Text style={[
                  styles.concurrentText,
                  { color: settings.maxConcurrentDownloads === num ? 'white' : palette.text },
                ]}>
                  {num}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <SectionTitle title="About" icon="information-circle" palette={palette} />

        <View style={[styles.aboutBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <BrandMark size={58} style={styles.appIcon} />
          <Text style={[styles.appName, { color: palette.text }]}>{APP_BRAND_NAME}</Text>
          <Text style={[styles.appVersion, { color: palette.muted }]}>Version {APP_VERSION_LABEL}</Text>
          <Text style={[styles.appBuild, { color: palette.muted }]}>Build {APP_BUILD_LABEL}</Text>
        </View>

        <SettingRow
          icon="open-outline"
          label="Visit Website"
          onPress={() => void openUrl(API_BASE_URL.replace(/\/api$/, ''))}
          palette={palette}
        />

        <SettingRow
          icon="logo-whatsapp"
          label="WhatsApp Support"
          value="+91 8619218048"
          onPress={() => void openUrl(`https://wa.me/918619218048?text=${APP_BRAND_NAME}%20support%20needed`)}
          palette={palette}
        />
      </View>

      {showDeveloperSection && (
        <View style={styles.section}>
          <SectionTitle title="Developer" icon="bug" palette={palette} />

          <SettingRow
            icon="git-branch"
            label="Version Info"
            value="1.0.4"
            palette={palette}
          />

          <SettingRow
            icon="build"
            label="Debug Info"
            onPress={() => void copyDebugInfo()}
            palette={palette}
          />

          <SettingRow
            icon="refresh"
            label="Reset Settings"
            onPress={handleResetApp}
            palette={palette}
          />

          <SettingRow
            icon="play-skip-back-outline"
            label="Show Onboarding Again"
            onPress={handleReplayOnboarding}
            palette={palette}
          />
        </View>
      )}

      {/* Footer */}
      <Text style={[styles.footer, { color: palette.muted }]}>
        © 2026 {APP_BRAND_NAME}. All rights reserved.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  content: {
    paddingVertical: spacing.md,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
  },
  headerTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium as any,
  },
  section: {
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingGroup: {
    gap: spacing.md,
  },
  groupLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  settingIconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
    color: colors.textPrimary,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  settingValue: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium as any,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.pillBg,
  },
  optionButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  optionText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
    color: colors.textPrimary,
  },
  optionTextActive: {
    color: 'white',
  },
  concurrentRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  concurrentButton: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.pillBg,
    alignItems: 'center',
  },
  concurrentButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  concurrentText: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
  },
  adminGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  adminStack: {
    gap: spacing.md,
  },
  adminTile: {
    width: '47%',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.xs,
  },
  adminNumber: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  adminLabel: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  adminPanel: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.xs,
  },
  adminPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panelTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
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
    minHeight: 76,
    textAlignVertical: 'top',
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
  inlineButtonRow: {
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
    minWidth: 110,
  },
  smallButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  smallButtonText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  emptyText: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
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
    color: colors.textPrimary,
  },
  userMeta: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  userCounts: {
    alignItems: 'flex-end',
  },
  userCount: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
  },
  userCountLabel: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
  },
  aboutBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  appIcon: {
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  appVersion: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  appBuild: {
    fontSize: typography.size.xs,
    color: colors.textTertiary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    textAlign: 'center',
    fontSize: typography.size.xs,
    color: colors.textTertiary,
  },
});
