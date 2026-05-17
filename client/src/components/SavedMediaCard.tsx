/**
 * SavedMediaCard - Card component for saved/bookmarked media
 */

import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '@/theme';
import { useSavedStore, type SavedItem } from '@/stores/savedStore';

interface SavedMediaCardProps {
  item: SavedItem;
  onPress?: () => void;
  onRemove?: (id: string) => void;
  layout?: 'grid' | 'list';
}

const PlatformBadge: Record<string, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  twitter: 'X',
  generic: 'Media',
};

const PlatformColor: Record<string, string> = {
  youtube: '#FF0000',
  tiktok: '#000000',
  instagram: '#E1306C',
  twitter: '#1DA1F2',
  generic: colors.accent,
};

export const SavedMediaCard: React.FC<SavedMediaCardProps> = ({
  item,
  onPress,
  onRemove,
  layout = 'list',
}) => {
  const { removeSavedItem } = useSavedStore();
  const palette = useAppPalette();

  const handleRemove = useCallback(
    (e: any) => {
      e.stopPropagation?.();
      if (onRemove) {
        onRemove(item.id);
      } else {
        removeSavedItem(item.id);
      }
    },
    [item.id, onRemove, removeSavedItem]
  );

  if (layout === 'grid') {
    return (
      <Pressable
        style={[
          styles.gridContainer,
          { backgroundColor: palette.card, borderColor: palette.border },
          shadows.md,
        ]}
        onPress={onPress}
      >
        {/* Thumbnail */}
        {item.thumbnail ? (
          <Image
            source={{ uri: item.thumbnail }}
            style={styles.gridThumbnail}
          />
        ) : (
          <View style={[styles.gridThumbnail, styles.gridPlaceholder, { backgroundColor: palette.placeholder }]}>
            <Ionicons
              name={item.contentType === 'Audio' ? 'musical-notes' : 'play'}
              size={32}
              color={palette.muted}
            />
          </View>
        )}

        {/* Type Badge */}
        <View
          style={[
            styles.typeBadge,
            {
              backgroundColor: PlatformColor[item.platform],
            },
          ]}
        >
          <Text style={styles.typeBadgeText}>{item.contentType}</Text>
        </View>

        {/* Remove Button */}
        <TouchableOpacity
          style={styles.removeButton}
          onPress={handleRemove}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close-circle-outline" size={24} color={colors.red} />
        </TouchableOpacity>

        {/* Title */}
        <Text style={[styles.gridTitle, { color: palette.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Channel */}
        {item.channel && (
          <Text style={[styles.gridChannel, { color: palette.muted }]} numberOfLines={1}>
            {item.channel}
          </Text>
        )}
      </Pressable>
    );
  }

  // List layout
  return (
    <Pressable
      style={[
        styles.listContainer,
        { backgroundColor: palette.card, borderColor: palette.border },
        shadows.sm,
      ]}
      onPress={onPress}
    >
      {/* Thumbnail */}
      <View style={styles.listThumbnailContainer}>
        {item.thumbnail ? (
          <Image
            source={{ uri: item.thumbnail }}
            style={styles.listThumbnail}
          />
        ) : (
          <View style={[styles.listThumbnail, styles.listPlaceholder, { backgroundColor: palette.placeholder }]}>
            <Ionicons
              name={item.contentType === 'Audio' ? 'musical-notes' : 'play'}
              size={24}
              color={palette.muted}
            />
          </View>
        )}

        {/* Type Badge */}
        <View
          style={[
            styles.listTypeBadge,
            {
              backgroundColor: PlatformColor[item.platform],
            },
          ]}
        >
          <Text style={styles.typeBadgeText}>{item.contentType[0]}</Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.listContent}>
        {/* Title */}
        <Text style={[styles.listTitle, { color: palette.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Metadata Row */}
        <View style={styles.metadataRow}>
          <Text style={[styles.metadata, { color: palette.muted }]} numberOfLines={1}>
            {PlatformBadge[item.platform]}
          </Text>
          {item.channel && (
            <Text style={[styles.metadata, { color: palette.muted }]} numberOfLines={1}>
              • {item.channel}
            </Text>
          )}
          {item.duration && (
            <Text style={[styles.metadata, { color: palette.muted }]} numberOfLines={1}>
              • {item.duration}
            </Text>
          )}
        </View>

        {/* Tags */}
        {item.tags.length > 0 && (
          <View style={styles.tagsRow}>
            {item.tags.slice(0, 2).map((tag) => (
              <View key={tag} style={[styles.tag, { backgroundColor: palette.pill }]}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
            {item.tags.length > 2 && (
              <Text style={[styles.tagMore, { color: palette.muted }]}>+{item.tags.length - 2}</Text>
            )}
          </View>
        )}
      </View>

      {/* Remove Button */}
      <TouchableOpacity
        style={styles.listRemoveButton}
        onPress={handleRemove}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="trash-outline" size={18} color={colors.red} />
      </TouchableOpacity>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  // Grid Layout
  gridContainer: {
    flex: 1,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    margin: spacing.sm,
    aspectRatio: 1,
  },
  gridThumbnail: {
    width: '100%',
    aspectRatio: 1,
  },
  gridPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.accent,
  },
  removeButton: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
  },
  gridTitle: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
  },
  gridChannel: {
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    fontSize: typography.size.xs,
  },
  typeBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    color: 'white',
  },

  // List Layout
  listContainer: {
    flexDirection: 'row',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
  },
  listThumbnailContainer: {
    position: 'relative',
  },
  listThumbnail: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
  },
  listPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  listTypeBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    flex: 1,
    gap: spacing.xs,
  },
  listTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadata: {
    fontSize: typography.size.xs,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  tagText: {
    fontSize: typography.size.xs,
    color: colors.accent,
    fontWeight: typography.weight.semibold as any,
  },
  tagMore: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
    marginLeft: spacing.xs,
  },
  listRemoveButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
});
