import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';
import appUpdateService, { AppUpdateInfo } from '@/services/appUpdateService';
import { useToast } from '@/providers/ToastProvider';

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;

export const AppUpdatePrompt: React.FC = () => {
  const palette = useAppPalette();
  const toast = useToast();
  const mountedRef = useRef(false);
  const checkingRef = useRef(false);
  const lastCheckedAtRef = useRef(0);
  const [update, setUpdate] = useState<AppUpdateInfo | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadQueued, setDownloadQueued] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const releaseNotes = Array.isArray(update?.releaseNotes) ? update.releaseNotes : [];

  const checkForUpdate = useCallback(async (force = false) => {
    const now = Date.now();
    if (checkingRef.current) {
      return;
    }

    if (!force && now - lastCheckedAtRef.current < UPDATE_CHECK_INTERVAL_MS) {
      return;
    }

    checkingRef.current = true;
    lastCheckedAtRef.current = now;

    try {
      const nextUpdate = await appUpdateService.checkForUpdate();
      if (!mountedRef.current) {
        return;
      }

      if (nextUpdate) {
        setDismissed(false);
        setDownloadQueued(false);
        setUpdate(nextUpdate);
      } else {
        setDismissed(false);
        setDownloadQueued(false);
        setUpdate(null);
      }
    } catch (error) {
      console.warn('App update check failed:', error);
      lastCheckedAtRef.current = 0;
    } finally {
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void checkForUpdate(true);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void checkForUpdate();
      }
    });

    return () => {
      mountedRef.current = false;
      subscription.remove();
    };
  }, [checkForUpdate]);

  const handleLater = useCallback(() => {
    if (update?.forceUpdate) {
      return;
    }

    setDismissed(true);
  }, [update?.forceUpdate]);

  const handleDownload = useCallback(async () => {
    if (!update || downloading || downloadQueued) {
      return;
    }

    try {
      setDownloading(true);
      await appUpdateService.downloadAndInstall(update);
      setDownloadQueued(true);
      toast.showSuccess('Update download started. Check Android notifications for progress.', 3500);
      if (!update.forceUpdate) {
        setDismissed(true);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Update download failed';
      toast.showError(message, 4000);
    } finally {
      setDownloading(false);
    }
  }, [downloadQueued, downloading, toast, update]);

  const visible = !!update && !dismissed;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={handleLater}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
            shadows.lg,
          ]}
        >
          <View style={styles.hero}>
            <View style={styles.iconWrap}>
              <Ionicons name="cloud-download-outline" size={30} color="white" />
            </View>
            <View style={styles.pulse} />
          </View>

          <Text style={[styles.title, { color: palette.text }]}>New update available</Text>
          <Text style={[styles.version, { color: palette.muted }]}>
            {update?.currentVersionName || 'Current'} to {update?.latestVersionName}
            {update?.apkSizeLabel ? `  -  ${update.apkSizeLabel}` : ''}
          </Text>

          <View style={[styles.notes, { backgroundColor: palette.pill }]}>
            {releaseNotes.slice(0, 3).map((note) => (
              <View key={note} style={styles.noteRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.green} />
                <Text style={[styles.note, { color: palette.text }]}>{note}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.message, { color: palette.muted }]}>
            Tap update to open the official APK download. After installing it once, this
            prompt will stop for the same version.
          </Text>

          <View style={styles.actions}>
            {!update?.forceUpdate && (
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  styles.laterButton,
                  { backgroundColor: palette.pill },
                  pressed && styles.pressed,
                ]}
                disabled={downloading}
                onPress={handleLater}
              >
                <Text style={[styles.laterText, { color: palette.text }]}>Later</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.updateButton,
                update?.forceUpdate && styles.fullButton,
                pressed && styles.pressed,
                (downloading || downloadQueued) && styles.disabled,
              ]}
              disabled={downloading || downloadQueued}
              onPress={handleDownload}
            >
              {downloading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons
                    name={downloadQueued ? 'checkmark-circle-outline' : 'download-outline'}
                    size={18}
                    color="white"
                  />
                  <Text style={styles.updateText}>
                    {downloadQueued ? 'Downloading' : 'Update now'}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  card: {
    width: '100%',
    maxWidth: 390,
    borderWidth: 1,
    borderRadius: 28,
    padding: spacing.xl,
    alignItems: 'center',
  },
  hero: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 62,
    height: 62,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    zIndex: 2,
  },
  pulse: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(229,57,53,0.18)',
  },
  title: {
    fontSize: 24,
    fontWeight: typography.weight.bold as any,
    textAlign: 'center',
  },
  version: {
    marginTop: spacing.xs,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
    textAlign: 'center',
  },
  notes: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  note: {
    flex: 1,
    fontSize: typography.size.sm,
    lineHeight: 19,
    fontWeight: typography.weight.semibold as any,
  },
  message: {
    marginTop: spacing.md,
    fontSize: typography.size.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
  button: {
    flex: 1,
    minHeight: 50,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  laterButton: {
    borderWidth: 1,
    borderColor: 'transparent',
  },
  updateButton: {
    backgroundColor: colors.accent,
  },
  fullButton: {
    flex: 1,
  },
  laterText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  updateText: {
    color: 'white',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.72,
  },
});

export default AppUpdatePrompt;
