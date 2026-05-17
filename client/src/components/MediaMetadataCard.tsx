/**
 * MediaMetadataCard - Displays detected media information
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '@/theme';
import { entranceAnimations } from '@/lib/animationsReanimated';
import type { MediaInfo } from '@/services/mediaAPIService';
import { MetadataFetchSkeleton } from './MetadataFetchSkeleton';
import { toUserFacingError } from '@/utils/userFacingErrors';

interface MediaMetadataCardProps {
  metadata: MediaInfo | null;
  isLoading: boolean;
  error?: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export const MediaMetadataCard: React.FC<MediaMetadataCardProps> = ({
  metadata,
  isLoading,
  error,
  onRetry,
  style,
}) => {
  const slideUpAnimation = entranceAnimations.slideUp(300, 100);
  const palette = useAppPalette();

  useEffect(() => {
    if (metadata || error || isLoading) {
      slideUpAnimation.trigger?.();
    }
  }, [metadata, error, isLoading]);

  if (isLoading) {
    return (
      <Animated.View
        style={[
          slideUpAnimation.animatedStyle,
          style,
        ]}
      >
        <MetadataFetchSkeleton />
      </Animated.View>
    );
  }

  if (error || !metadata) {
    return (
      <Animated.View
        style={[
          slideUpAnimation.animatedStyle,
          styles.container,
          styles.errorContainer,
          { backgroundColor: palette.card, borderColor: palette.border },
          style,
        ]}
      >
        <View style={styles.errorContent}>
          <Ionicons name="alert-circle" size={40} color={colors.red} />
          <Text style={styles.errorText}>
            {toUserFacingError(error || 'Unable to load metadata', 'Unable to load metadata')}
          </Text>
          <Text style={[styles.errorSubtext, { color: palette.muted }]}>Please check the URL and try again</Text>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        slideUpAnimation.animatedStyle,
        styles.container,
        { backgroundColor: palette.card, borderColor: palette.border },
        style,
      ]}
    >
      {/* Thumbnail */}
      <View style={styles.thumbnailWrapper}>
        <Image
          source={{ uri: metadata.thumbnail }}
          style={[styles.thumbnail, { backgroundColor: palette.placeholder }]}
          onError={() => {
            // Handle image load error
          }}
        />
        {/* Duration Badge */}
        <View style={[styles.durationBadge, shadows.md]}>
          <Ionicons name="play" size={12} color="white" />
          <Text style={styles.durationText}>
            {formatDuration(metadata.duration || 0)}
          </Text>
        </View>
      </View>

      {/* Info Content */}
      <View style={styles.content}>
        {/* Title */}
        <Text style={[styles.title, { color: palette.text }]} numberOfLines={2} ellipsizeMode="tail">
          {metadata.title}
        </Text>

        {/* Channel */}
        <Text style={[styles.channel, { color: palette.muted }]} numberOfLines={1}>
          {metadata.author || 'Unknown author'}
        </Text>

        {/* Meta Row (Views + Uploaded) */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="eye" size={14} color={palette.muted} />
            <Text style={[styles.metaText, { color: palette.muted }]}>
              {formatViews(metadata.viewCount || 0)}
            </Text>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: palette.border }]} />
          <View style={styles.metaItem}>
            <Ionicons name="calendar" size={14} color={palette.muted} />
            <Text style={[styles.metaText, { color: palette.muted }]}>{formatUploadDate(metadata.uploadDate)}</Text>
          </View>
        </View>

        {/* Description Preview */}
        <Text style={[styles.description, { color: palette.subtle }]} numberOfLines={2} ellipsizeMode="tail">
          {metadata.description}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.md,
    marginBottom: spacing.md,
  },
  errorContainer: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 140,
  },
  errorContent: {
    alignItems: 'center',
    gap: spacing.md,
  },
  errorText: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold as any,
    color: colors.red,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: typography.size.sm,
    textAlign: 'center',
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  durationBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  durationText: {
    color: 'white',
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  shortsBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  shortsBadgeText: {
    color: 'white',
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  title: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold as any,
    lineHeight: 20,
  },
  channel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium as any,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  metaDivider: {
    width: 1,
    height: 12,
  },
  description: {
    fontSize: typography.size.xs,
    lineHeight: 16,
    marginTop: spacing.xs,
  },
});

function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

function formatViews(views: number): string {
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M views`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K views`;
  return `${views} views`;
}

function formatUploadDate(uploadDate?: string): string {
  if (!uploadDate || uploadDate.length !== 8) return 'Unknown date';
  return `${uploadDate.slice(0, 4)}-${uploadDate.slice(4, 6)}-${uploadDate.slice(6, 8)}`;
}
