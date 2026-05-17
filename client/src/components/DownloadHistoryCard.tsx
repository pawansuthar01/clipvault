import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from './Badge';
import { DownloadProgressCard } from './DownloadProgressCard';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '../theme';
import type { DownloadItem } from '../stores/downloadsStore';

interface DownloadHistoryCardProps {
  item: DownloadItem;
  onAction: (id: string, action: 'cancel' | 'showSaved' | 'remove') => void;
  style?: ViewStyle;
}

export const DownloadHistoryCard: React.FC<DownloadHistoryCardProps> = ({
  item,
  onAction,
  style,
}) => {
  const palette = useAppPalette();
  const isActive = ['queued', 'downloading', 'processing'].includes(item.status);
  const isCompleted = item.status === 'completed';
  const isLocalSavePending = item.localSaveStatus === 'pending';
  const isSavingLocal = item.localSaveStatus === 'saving';
  const isSavedLocal = item.localSaveStatus === 'saved';
  const isLocalSaveFailed = item.localSaveStatus === 'failed';
  const isLocalDeleted = item.localSaveStatus === 'deleted';
  const statusLabel = isSavedLocal
    ? 'Saved in Gallery'
    : isLocalDeleted
      ? 'Deleted from phone'
    : isActive
      ? 'Downloading'
      : isSavingLocal || isLocalSavePending
        ? 'Saving to phone'
        : isLocalSaveFailed
          ? 'Save failed'
          : isCompleted
            ? 'Done'
            : item.status;
  const actionName = isActive ? 'cancel' : isSavedLocal ? 'showSaved' : 'remove';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: palette.placeholder }]}>
        {item.thumbnail ? (
          <Image source={{ uri: item.thumbnail }} style={styles.thumbImage} />
        ) : (
          <Ionicons name="play" size={18} color={palette.muted} />
        )}
      </View>

      <View style={styles.contentWrap}>
        <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.metaRow}>
          <Badge
            label={statusLabel}
            type={isCompleted ? 'done' : isActive ? 'progress' : 'error'}
          />
          <Text style={[styles.meta, { color: palette.muted }]}>{item.format.toUpperCase()} • {item.quality}</Text>
        </View>
        {isActive && (
          <DownloadProgressCard
            title=""
            meta=""
            progress={item.progress}
            style={styles.progressCard}
          />
        )}
      </View>

      <Pressable
        style={[
          styles.action,
          { backgroundColor: palette.isDark ? 'rgba(229,57,53,0.16)' : colors.redLight },
          !isActive && (isSavingLocal || isLocalSavePending) && styles.actionDisabled,
        ]}
        disabled={!isActive && (isSavingLocal || isLocalSavePending)}
        onPress={() => onAction(item.downloadId, actionName)}
      >
        <Ionicons
          name={
            isActive
              ? 'close'
              : isSavingLocal || isLocalSavePending
                ? 'hourglass-outline'
                : isSavedLocal
                  ? 'checkmark-done-outline'
                  : 'trash-outline'
          }
          size={16}
          color={colors.red}
        />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.xxl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    ...shadows.xs,
  },
  thumb: {
    width: 52,
    height: 38,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  contentWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  meta: {
    fontSize: typography.size.xs,
  },
  progressCard: {
    marginTop: spacing.md,
  },
  action: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
  },
  actionDisabled: {
    opacity: 0.6,
  },
});
