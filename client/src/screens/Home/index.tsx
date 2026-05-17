import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  URLPasteInput,
  FormatSelector,
  type FormatType,
  QualitySelector,
  DownloadHistoryCard,
  SectionHeader,
  MediaMetadataCard,
  DownloadActionBar,
  DownloadQueueSection,
  BrandMark,
} from '../../components';
import { colors, spacing, typography, shadows, useAppPalette } from '../../theme';
import { APP_BRAND_NAME } from '../../config/branding';
import { useDownloadsStore } from '../../stores/downloadsStore';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useToast } from '../../hooks/useToast';
import mediaAPIService, {
  type MediaInfo,
  type QualityOption,
} from '../../services/mediaAPIService';
import socketIOClient from '../../services/socketIOClient';
import { toUserFacingError } from '../../utils/userFacingErrors';

type DownloadState = 'idle' | 'fetching' | 'success' | 'error';

export const HomeScreen: React.FC = () => {
  const [urlInput, setUrlInput] = useState('');
  const [downloadState, setDownloadState] = useState<DownloadState>('idle');
  const [metadata, setMetadata] = useState<MediaInfo | null>(null);
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [urlError, setUrlError] = useState('');
  const [selectedFormatTemp, setSelectedFormatTemp] = useState<FormatType>('Video');
  const [selectedQualityTemp, setSelectedQualityTemp] = useState('best');
  const [isStartingDownload, setIsStartingDownload] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const maxConcurrentDownloads = useSettingsStore((state) => state.maxConcurrentDownloads);
  const palette = useAppPalette();
  const toast = useToast();

  const {
    downloads,
    startDownload,
    removeDownload,
    cancelDownload,
  } = useDownloadsStore();

  const fetchMetadata = useCallback(async (url: string) => {
    try {
      setDownloadState('fetching');
      if (!isAuthenticated) {
        throw new Error('Please sign in before importing media.');
      }

      const data = await mediaAPIService.fetchMediaInfo(url);

      if (!data) {
        throw new Error('Backend did not return media metadata.');
      }

      const qualityOptions = await mediaAPIService.getQualityOptions(url).catch(() => []);
      setMetadata(data);
      setQualities(qualityOptions);
      setSelectedQualityTemp(qualityOptions[0]?.label || qualityOptions[0]?.resolution || 'best');
      setDownloadState('success');
    } catch (error: any) {
      setMetadata(null);
      setQualities([]);
      setUrlError(toUserFacingError(error, 'Failed to fetch media information.'));
      setDownloadState('error');
    }
  }, [isAuthenticated]);

  const handleUrlChange = useCallback(
    (url: string) => {
      setUrlInput(url);
      setUrlError('');
      setMetadata(null);
      setQualities([]);

      if (url.length === 0) {
        setDownloadState('idle');
        return;
      }

      try {
        new URL(url);
      } catch {
        setUrlError('Invalid URL. Please enter a valid link.');
        setDownloadState('error');
        return;
      }

      fetchMetadata(url);
    },
    [fetchMetadata]
  );

  const handleDownloadStart = useCallback(async () => {
    if (!metadata || !urlInput) {
      setUrlError('Please provide a valid URL.');
      return;
    }

    if (!isAuthenticated) {
      toast.showError('Please sign in before starting a download.');
      return;
    }

    const format = selectedFormatTemp === 'Audio' ? 'mp3' : 'mp4';
    const audioOnly = selectedFormatTemp === 'Audio';
    const quality = selectedQualityTemp || 'best';

    const isDuplicate = downloads.some(
      (download) =>
        download.mediaUrl === urlInput &&
        download.quality === quality &&
        !['completed', 'failed', 'cancelled'].includes(download.status)
    );

    if (isDuplicate) {
      toast.showInfo('This media is already downloading.');
      return;
    }

    const activeDownloads = downloads.filter((download) =>
      ['queued', 'downloading', 'processing'].includes(download.status)
    ).length;

    if (activeDownloads >= maxConcurrentDownloads) {
      toast.showWarning(`Max ${maxConcurrentDownloads} concurrent downloads reached.`);
      return;
    }

    try {
      setIsStartingDownload(true);

      // Warn user if YouTube quality will be capped at 720p (single-stream limit)
      const isYouTube = urlInput.includes('youtube.com') || urlInput.includes('youtu.be');
      const qualityHeight = parseInt(quality?.match(/(\d{3,4})/)?.[1] || '0', 10);
      if (isYouTube && !audioOnly && qualityHeight > 720) {
        toast.showInfo('YouTube downloads are limited to 720p for speed. Higher quality requires extra processing time.');
      }

      const response = await mediaAPIService.startDownload({
        mediaUrl: urlInput,
        quality,
        format,
        audioOnly,
      });

      if (!response?.success || !response.download) {
        throw new Error(response?.error || 'Download could not be started.');
      }

      startDownload({
        ...response.download,
        status: response.download.status === 'queued' ? 'downloading' : response.download.status,
        localSaveStatus: 'pending',
      });
      socketIOClient.subscribeToDownload(response.download.downloadId);

      setUrlInput('');
      setMetadata(null);
      setQualities([]);
      setUrlError('');
      setDownloadState('idle');
    } catch (error: any) {
      toast.showError(toUserFacingError(error, 'Failed to start download.'));
    } finally {
      setIsStartingDownload(false);
    }
  }, [
    metadata,
    urlInput,
    selectedFormatTemp,
    selectedQualityTemp,
    downloads,
    startDownload,
    isAuthenticated,
    maxConcurrentDownloads,
    toast,
  ]);

  const handleHistoryAction = useCallback(
    async (downloadId: string, action: 'cancel' | 'showSaved' | 'remove') => {
      if (action === 'cancel') {
        await cancelDownload(downloadId);
        return;
      }

      if (action === 'showSaved') {
        const download = downloads.find((item) => item.downloadId === downloadId);
        if (download?.localSaveStatus === 'saved') {
          toast.showSuccess(`Saved: ${download.localPath || download.localFileName || 'Gallery/ClipVault'}`);
        }
        return;
      }

      removeDownload(downloadId);
    },
    [cancelDownload, downloads, removeDownload, toast]
  );

  const handleFormatChange = useCallback((format: FormatType) => {
    setSelectedFormatTemp(format);
    setSelectedQualityTemp(format === 'Audio' ? 'Audio Only' : qualities[0]?.label || 'best');
  }, [qualities]);

  const currentQualities =
    selectedFormatTemp === 'Audio'
      ? ['Audio Only']
      : qualities
          .filter((quality) => quality.resolution !== 'audio')
          .map((quality) => quality.label || quality.resolution);

  const isLoading = downloadState === 'fetching';
  const isValid = downloadState === 'success';
  const activeDownloads = downloads.filter((download) =>
    ['queued', 'downloading', 'processing'].includes(download.status)
  );
  const actionState =
    isStartingDownload || downloadState === 'fetching'
      ? 'loading'
      : downloadState === 'error'
        ? 'error'
        : 'idle';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: palette.bg }]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <View>
            <View style={styles.logoRow}>
              <BrandMark size={32} style={styles.logoIcon} />
              <Text style={[styles.logo, { color: palette.text }]}>{APP_BRAND_NAME}</Text>
            </View>
            <Text style={[styles.headerSub, { color: palette.muted }]}>Paste a link and save it locally</Text>
          </View>
        </View>

        <View style={styles.inputSection}>
          <URLPasteInput
            value={urlInput}
            onChangeText={handleUrlChange}
            isLoading={isLoading}
            isValid={isValid && !urlError}
            error={urlError}
            placeholder="Paste media URL"
          />

          {urlInput.length > 0 && (
            <MediaMetadataCard
              metadata={metadata}
              isLoading={isLoading}
              error={urlError}
              style={styles.metadataCard}
            />
          )}

          {urlInput.length > 0 && !isLoading && metadata && (
            <>
              <FormatSelector
                selectedFormat={selectedFormatTemp}
                onSelectFormat={handleFormatChange}
                style={styles.formatSelector}
              />

              <QualitySelector
                qualities={currentQualities.length > 0 ? currentQualities : ['best']}
                selectedQuality={selectedQualityTemp}
                onSelectQuality={setSelectedQualityTemp}
                style={styles.qualitySelector}
              />

              <DownloadActionBar
                onDownload={handleDownloadStart}
                state={actionState}
                isEnabled={isValid && !urlError && !!selectedQualityTemp && !isStartingDownload}
                style={styles.actionBar}
              />
            </>
          )}
        </View>

        {activeDownloads.length > 0 && (
          <View style={styles.queueSection}>
            <SectionHeader title="Downloading to Phone" />
            <DownloadQueueSection
              maxVisible={3}
              onCancel={(id) => cancelDownload(id)}
              style={styles.queueContainer}
            />
          </View>
        )}

        {downloads.length > 0 && (
          <>
            <SectionHeader
              title={`Downloads (${downloads.length})`}
              style={styles.sectionTitle}
            />
            <View style={styles.historyList}>
              {downloads.slice(0, 5).map((item) => (
                <DownloadHistoryCard
                  key={item.downloadId}
                  item={item}
                  onAction={handleHistoryAction}
                />
              ))}
            </View>
          </>
        )}

        {downloads.length === 0 && urlInput.length === 0 && (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: palette.pill }]}>
              <Ionicons name="document-outline" size={48} color={palette.subtle} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.text }]}>No downloads yet</Text>
            <Text style={[styles.emptySubtitle, { color: palette.muted }]}>Paste a URL above to download directly to your phone</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    ...shadows.sm,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  logo: {
    fontSize: typography.size.xxxl,
    fontWeight: typography.weight.black as any,
  },
  logoIcon: {
    ...shadows.sm,
  },
  headerSub: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium as any,
  },
  inputSection: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  metadataCard: {
    marginTop: spacing.md,
  },
  formatSelector: {
    marginTop: spacing.md,
  },
  qualitySelector: {
    marginTop: spacing.sm,
  },
  actionBar: {
    marginTop: spacing.lg,
  },
  queueSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  queueContainer: {
    borderRadius: 12,
  },
  sectionTitle: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  historyList: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  emptyState: {
    marginTop: spacing.xxxl * 2,
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold as any,
  },
  emptySubtitle: {
    fontSize: typography.size.sm,
    textAlign: 'center',
  },
});
