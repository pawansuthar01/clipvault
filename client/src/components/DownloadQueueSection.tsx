/**
 * DownloadQueueSection - Displays active downloads and save status
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '@/theme';
import { entranceAnimations } from '@/lib/animationsReanimated';
import { AnimatedProgressBar } from './AnimatedProgressBar';
import { useDownloadsStore, type DownloadItem } from '@/stores/downloadsStore';

interface DownloadQueueSectionProps {
  maxVisible?: number;
  onItemPress?: (id: string) => void;
  onCancel?: (id: string) => void;
  style?: ViewStyle;
}

export const DownloadQueueSection: React.FC<DownloadQueueSectionProps> = ({
  maxVisible = 3,
  onItemPress,
  onCancel,
  style,
}) => {
  const palette = useAppPalette();
  const downloads = useDownloadsStore((state) =>
    state
      .getActiveDownloads()
      .slice(0, maxVisible)
  );
  const slideAnimation = entranceAnimations.slideUp(300, 0);

  useEffect(() => {
    slideAnimation.trigger?.();
  }, [downloads.length]);

  if (downloads.length === 0) {
    return null;
  }

  return (
    <Animated.View
      style={[
        slideAnimation.animatedStyle,
        styles.container,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Text style={[styles.title, { color: palette.text }]}>Downloading</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{downloads.length}</Text>
        </View>
      </View>

      {/* Download Items */}
      <View style={[styles.list, { borderTopColor: palette.border }]}>
        {downloads.map((download) => (
          <DownloadQueueItem
            key={download.downloadId}
            download={download}
            onPress={() => onItemPress?.(download.downloadId)}
            onCancel={() => onCancel?.(download.downloadId)}
          />
        ))}
      </View>
    </Animated.View>
  );
};

interface DownloadQueueItemProps {
  download: DownloadItem;
  onPress?: () => void;
  onCancel?: () => void;
}

const DownloadQueueItem: React.FC<DownloadQueueItemProps> = ({
  download,
  onPress,
  onCancel,
}) => {
  const palette = useAppPalette();
  const isActive = ['queued', 'downloading', 'processing'].includes(download.status);
  const statusColor = isActive ? colors.green : colors.red;

  const statusIcon = isActive ? 'cloud-download' : 'alert-circle';

  const formatSpeed = (bytesPerSecond: number): string => {
    if (bytesPerSecond === 0) return '—';
    const sizes = ['B/s', 'KB/s', 'MB/s'];
    let s = bytesPerSecond;
    let i = 0;
    while (s >= 1024 && i < sizes.length - 1) {
      s /= 1024;
      i++;
    }
    return `${s.toFixed(1)} ${sizes[i]}`;
  };

  const formatETA = (ms: number): string => {
    if (ms === 0 || ms < 0) return '—';
    const seconds = Math.ceil(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  };

  return (
    <TouchableOpacity
      style={[styles.item, { borderLeftColor: statusColor, borderBottomColor: palette.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Icon + Info */}
      <View style={styles.itemContent}>
        <View style={[styles.iconBox, { backgroundColor: palette.pill }]}>
          <Ionicons name={statusIcon as any} size={16} color={statusColor} />
        </View>

        <View style={styles.info}>
          {/* Title */}
          <Text style={[styles.itemTitle, { color: palette.text }]} numberOfLines={1} ellipsizeMode="tail">
            {download.title}
          </Text>

          {/* Progress Bar */}
          <View style={styles.progressSection}>
            <AnimatedProgressBar
              progress={download.progress}
              height={3}
              backgroundColor={palette.pill}
              progressColor={statusColor}
              animated
              duration={200}
            />
          </View>

          {/* Meta Row */}
          <View style={styles.metaRow}>
            <Text style={[styles.metaText, { color: palette.muted }]}>{download.progress.toFixed(0)}%</Text>
            {isActive && (
              <>
                <Text style={[styles.metaDot, { color: palette.subtle }]}>•</Text>
                <Text style={[styles.metaText, { color: palette.muted }]}>{formatSpeed(download.speed || 0)}</Text>
                <Text style={[styles.metaDot, { color: palette.subtle }]}>•</Text>
                <Text style={[styles.metaText, { color: palette.muted }]}>{formatETA(download.eta || 0)}</Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={onCancel}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.actionButton}
        >
          <Ionicons name="close" size={18} color={palette.muted} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold as any,
  },
  badge: {
    backgroundColor: colors.accent,
    borderRadius: borderRadius.full,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    color: 'white',
  },
  list: {
    borderTopWidth: 0.5,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderLeftWidth: 3,
    borderBottomWidth: 0.5,
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  itemTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
  },
  progressSection: {
    marginVertical: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  metaDot: {
    fontSize: typography.size.xs,
  },
  actions: {
    paddingLeft: spacing.md,
  },
  actionButton: {
    padding: spacing.sm,
  },
});
