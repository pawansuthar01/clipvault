/**
 * SavedScreen - Media library for bookmarked content
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  RefreshControl,
  FlatListProps,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  SavedMediaCard,
  EmptyState,
} from '../../components';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '../../theme';
import { useDownloadsStore, type DownloadItem } from '../../stores/downloadsStore';
import { type SavedItem } from '../../stores/savedStore';
import { isSavedFileAvailable } from '../../services/deviceDownloadService';
import { useToast } from '../../hooks/useToast';

type SortOption = 'newest' | 'oldest' | 'title' | 'platform';
type LayoutMode = 'grid' | 'list';

export const SavedScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [layout, setLayout] = useState<LayoutMode>('list');
  const [platformFilter, setPlatformFilter] = useState<'all' | SavedItem['platform']>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const palette = useAppPalette();
  const toast = useToast();

  const { downloads, removeDownload, markLocalFileDeleted } = useDownloadsStore();

  const savedDownloads = useMemo(
    () => downloads.filter((download) => download.localSaveStatus === 'saved'),
    [downloads]
  );

  const allItems = useMemo(
    () => savedDownloads.map(downloadToSavedItem),
    [savedDownloads]
  );

  const validateSavedDownloads = useCallback(async () => {
    for (const download of savedDownloads) {
      const exists = await isSavedFileAvailable(download);
      if (!exists) {
        markLocalFileDeleted(download.downloadId);
      }
    }
  }, [markLocalFileDeleted, savedDownloads]);

  useFocusEffect(
    useCallback(() => {
      void validateSavedDownloads();
    }, [validateSavedDownloads])
  );

  // Apply filters and sorting
  const filteredItems = useMemo(() => {
    let result = allItems;

    // Platform filter
    if (platformFilter !== 'all') {
      result = result.filter((item) => item.platform === platformFilter);
    }

    // Search filter
    if (searchQuery.length > 0) {
      const query = searchQuery.toLowerCase();
      result = result.filter((item) =>
        item.title.toLowerCase().includes(query) ||
        item.url.toLowerCase().includes(query) ||
        item.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // Sort
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.savedAt - b.savedAt;
        case 'title':
          return a.title.localeCompare(b.title);
        case 'platform':
          return a.platform.localeCompare(b.platform);
        case 'newest':
        default:
          return b.savedAt - a.savedAt;
      }
    });

    return result;
  }, [allItems, searchQuery, platformFilter, sortBy]);

  const stats = useMemo(() => {
    const byPlatform: Record<string, number> = {};
    allItems.forEach((item) => {
      byPlatform[item.platform] = (byPlatform[item.platform] || 0) + 1;
    });
    return { total: allItems.length, byPlatform };
  }, [allItems]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await validateSavedDownloads();
    setIsRefreshing(false);
  }, [validateSavedDownloads]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const handleSortChange = useCallback(() => {
    const sortOptions: SortOption[] = ['newest', 'oldest', 'title', 'platform'];
    const currentIndex = sortOptions.indexOf(sortBy);
    const nextIndex = (currentIndex + 1) % sortOptions.length;
    setSortBy(sortOptions[nextIndex]);
  }, [sortBy]);

  const handleLayoutToggle = useCallback(() => {
    setLayout((prev) => (prev === 'list' ? 'grid' : 'list'));
  }, []);

  const renderItem: FlatListProps<SavedItem>['renderItem'] = ({ item }) => (
    <SavedMediaCard
      item={item}
      layout={layout}
      onPress={() => {
        Linking.openURL(item.url).catch(() => {
          toast.showError('Could not open this downloaded file.');
        });
      }}
      onRemove={() => removeDownload(item.id)}
    />
  );

  const numColumns = layout === 'grid' ? 2 : 1;

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }, shadows.sm]}>
        <View>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Saved</Text>
          <Text style={[styles.headerStats, { color: palette.muted }]}>
            {stats.total} • {Object.keys(stats.byPlatform).length} platforms
          </Text>
        </View>
      </View>

      {/* Controls Bar */}
      <View style={[styles.controlsBar, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        {/* Search */}
        <View style={[styles.searchbox, { backgroundColor: palette.surfaceAlt }, shadows.sm]}>
          <Ionicons name="search" size={18} color={palette.subtle} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Search saved items..."
            placeholderTextColor={palette.subtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable 
              onPress={handleClearSearch}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={18} color={palette.muted} />
            </Pressable>
          )}
        </View>

        {/* Platform Filter Pills */}
        <View style={styles.filterRow}>
          {(['all', 'youtube', 'tiktok', 'instagram', 'twitter'] as const).map((platform) => (
            <Pressable
              key={platform}
              style={[
                styles.platformPill,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                platformFilter === platform && styles.platformPillActive,
              ]}
              onPress={() => setPlatformFilter(platform)}
            >
              <Ionicons
                name={
                  platform === 'youtube'
                    ? 'logo-youtube'
                    : platform === 'tiktok'
                    ? 'logo-tiktok'
                    : platform === 'instagram'
                    ? 'logo-instagram'
                    : platform === 'twitter'
                    ? 'logo-twitter'
                    : 'apps'
                }
                size={14}
                color={platformFilter === platform ? 'white' : palette.muted}
              />
            </Pressable>
          ))}
        </View>

        {/* Sort and Layout Controls */}
        <View style={styles.controlRow}>
          <Pressable style={[styles.controlButton, { backgroundColor: palette.pill }]} onPress={handleSortChange}>
            <Ionicons
              name={sortBy === 'newest' ? 'arrow-down' : 'arrow-up'}
              size={16}
              color={colors.accent}
            />
            <Text style={styles.controlButtonText}>
              {sortBy === 'newest' ? 'Newest' : sortBy === 'oldest' ? 'Oldest' : sortBy === 'title' ? 'Title' : 'Platform'}
            </Text>
          </Pressable>

          <Pressable style={[styles.controlButton, { backgroundColor: palette.pill }]} onPress={handleLayoutToggle}>
            <Ionicons
              name={layout === 'grid' ? 'list' : 'grid'}
              size={16}
              color={colors.accent}
            />
          </Pressable>
        </View>
      </View>

      {/* List */}
      {filteredItems.length > 0 ? (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={numColumns}
          key={numColumns} // Force re-render when numColumns changes
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
              progressBackgroundColor={palette.surface}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={searchQuery ? 'search' : 'bookmark-outline'}
            title={searchQuery ? 'No results found' : 'No saved items yet'}
            subtitle={
              searchQuery
                ? 'Try a different search term'
                : 'Completed downloads will appear here'
            }
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold as any,
    marginBottom: spacing.xs,
  },
  headerStats: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium as any,
  },
  controlsBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 0.5,
  },
  searchbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.size.sm,
    paddingVertical: spacing.xs,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  platformPill: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  platformPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  controlRow: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'flex-end',
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: `${colors.accent}15`,
  },
  controlButtonText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
    color: colors.accent,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
});

function downloadToSavedItem(download: DownloadItem): SavedItem {
  const platform = normalizePlatform(download.platform);

  return {
    id: download.downloadId,
    url: download.downloadUri || download.galleryUri || download.localUri || download.mediaUrl,
    title: download.title,
    platform,
    contentType: download.audioOnly ? 'Audio' : 'Video',
    savedAt: download.savedAt || download.completedAt || download.createdAt || Date.now(),
    thumbnail: download.thumbnail,
    tags: [download.format?.toUpperCase(), download.quality].filter(Boolean),
  };
}

function normalizePlatform(platform?: string): SavedItem['platform'] {
  const normalized = (platform || '').toLowerCase();
  if (normalized.includes('youtube')) return 'youtube';
  if (normalized.includes('tiktok')) return 'tiktok';
  if (normalized.includes('instagram')) return 'instagram';
  if (normalized.includes('twitter') || normalized === 'x') return 'twitter';
  return 'generic';
}
