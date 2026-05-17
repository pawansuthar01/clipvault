/**
 * HistoryScreen - Advanced download history with grouping, search, and actions
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  SectionListData,
  SectionListRenderItem,
  TextInput,
  Pressable,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  SwipeableRow,
  SectionHeader,
  EmptyState,
  DownloadHistoryCard,
} from '../../components';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '../../theme';
import { useDownloadsStore, type DownloadItem } from '../../stores/downloadsStore';
import {
  groupDownloadsByDate,
  filterDownloads,
  sortDownloads,
  getDownloadStats,
  type DownloadFilter,
  type SortOption,
} from '../../utils/historyGrouping';

interface SectionData {
  title: string;
  data: DownloadItem[];
}

export const HistoryScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<DownloadFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const palette = useAppPalette();

  const { downloads, removeDownload, syncFromBackend } = useDownloadsStore();

  // Apply filtering and sorting
  const processedDownloads = useMemo(() => {
    let result = filterDownloads(downloads, filterMode, searchQuery);
    result = sortDownloads(result, sortBy);
    return result;
  }, [downloads, filterMode, searchQuery, sortBy]);

  // Group by date
  const groupedData = useMemo(() => {
    const grouped = groupDownloadsByDate(processedDownloads);
    return grouped.map((group) => ({
      title: group.date,
      data: group.downloads,
    }));
  }, [processedDownloads]);

  // Calculate stats
  const stats = useMemo(() => getDownloadStats(downloads), [downloads]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const mediaAPIService = (await import('../../services/mediaAPIService')).default;
      const backendDownloads = await mediaAPIService.getDownloadHistory(50);
      syncFromBackend(backendDownloads);
    } finally {
      setIsRefreshing(false);
    }
  }, [syncFromBackend]);

  const handleRemove = useCallback(
    (id: string) => {
      removeDownload(id);
    },
    [removeDownload]
  );

  const renderItem: SectionListRenderItem<DownloadItem, SectionData> = ({ item }) => (
    <SwipeableRow
      rightAction={{
        label: 'Delete',
        backgroundColor: colors.red,
        icon: <Ionicons name="trash" size={18} color="white" />,
      }}
      leftAction={{
        label: 'Delete',
        backgroundColor: colors.red,
        icon: <Ionicons name="trash" size={18} color="white" />,
      }}
      onSwipeLeft={() => handleRemove(item.downloadId)}
      onSwipeRight={() => handleRemove(item.downloadId)}
      maxSwipe={88}
    >
      <DownloadHistoryCard
        item={item}
        onAction={(id, action) => {
          if (action === 'remove') {
            handleRemove(id);
          }
        }}
      />
    </SwipeableRow>
  );

  const renderSectionHeader = ({ section }: { section: SectionListData<DownloadItem, SectionData> }) => (
    <View style={styles.sectionHeaderContainer}>
      <Text style={[styles.sectionHeaderText, { color: palette.muted }]}>{section.title}</Text>
      <Text style={styles.sectionHeaderCount}>{section.data.length}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }, shadows.sm]}>
        <View>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Downloads</Text>
          <Text style={[styles.headerStats, { color: palette.muted }]}>
            {stats.downloading} downloading • {stats.completed} completed
          </Text>
        </View>
      </View>

      {/* Filter & Sort Bar */}
      <View style={[styles.controlsBar, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        {/* Search */}
        <View style={[styles.searchbox, { backgroundColor: palette.surfaceAlt }, shadows.sm]}>
          <Ionicons name="search" size={18} color={palette.subtle} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Search downloads..."
            placeholderTextColor={palette.subtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={18} color={palette.muted} />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(['all', 'downloading', 'completed', 'failed'] as const).map((filter) => (
            <Pressable
              key={filter}
              style={[
                styles.filterPill,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                filterMode === filter && styles.filterPillActive,
              ]}
              onPress={() => setFilterMode(filter)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  { color: palette.muted },
                  filterMode === filter && styles.filterPillTextActive,
                ]}
              >
                {filter === 'all'
                  ? 'All'
                  : filter === 'downloading'
                  ? 'Downloading'
                  : filter === 'completed'
                  ? 'Done'
                  : 'Failed'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Sort Dropdown */}
        <View style={styles.sortRow}>
          <Pressable
            style={[
              styles.sortButton,
              { backgroundColor: palette.surfaceAlt },
              sortBy === 'recent' && styles.sortButtonActive,
            ]}
            onPress={() => setSortBy(sortBy === 'recent' ? 'oldest' : 'recent')}
          >
            <Ionicons
              name={sortBy === 'recent' ? 'arrow-down' : 'arrow-up'}
              size={16}
              color={sortBy === 'recent' ? colors.accent : palette.muted}
            />
            <Text
              style={[
                styles.sortButtonText,
                { color: palette.muted },
                sortBy === 'recent' && styles.sortButtonTextActive,
              ]}
            >
              {sortBy === 'recent' ? 'Newest' : 'Oldest'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* List */}
      {groupedData.length > 0 ? (
        <SectionList
          sections={groupedData}
          keyExtractor={(item) => item.downloadId}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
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
            icon="document-text-outline"
            title={searchQuery ? 'No results found' : 'No downloads yet'}
            subtitle={
              searchQuery
                ? `Try a different search term`
                : `Your download history will appear here`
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
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  filterPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterPillText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
  },
  filterPillTextActive: {
    color: 'white',
  },
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  sortButtonActive: {
    backgroundColor: `${colors.accent}15`,
  },
  sortButtonText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
  },
  sortButtonTextActive: {
    color: colors.accent,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  sectionHeaderText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionHeaderCount: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold as any,
    color: colors.accent,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
});
