/**
 * DownloadActionBar - Main download trigger button and state display
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedButton } from './AnimatedButton';
import { colors, spacing, borderRadius } from '@/theme';

export type ActionState = 'idle' | 'loading' | 'success' | 'error';

interface DownloadActionBarProps {
  onDownload: () => void;
  onSettings?: () => void;
  state?: ActionState;
  isEnabled?: boolean;
  style?: ViewStyle;
}

export const DownloadActionBar: React.FC<DownloadActionBarProps> = ({
  onDownload,
  onSettings,
  state = 'idle',
  isEnabled = true,
  style,
}) => {
  const isLoading = state === 'loading';
  const isError = state === 'error';

  let buttonTitle = 'Download';
  let buttonIcon: any = 'download';
  let buttonVariant: 'primary' | 'secondary' | 'tertiary' = 'primary';

  if (isLoading) {
    buttonTitle = 'Downloading...';
    buttonIcon = 'cloud-download';
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.row}>
        {/* Download Button */}
        <AnimatedButton
          title={buttonTitle}
          onPress={onDownload}
          icon={buttonIcon}
          iconPosition="left"
          loading={isLoading}
          disabled={!isEnabled || isLoading}
          variant={isError ? 'secondary' : buttonVariant}
          style={styles.downloadButton}
          fullWidth
        />

        {/* Settings Button */}
        {onSettings && (
          <AnimatedButton
            title=""
            icon="settings"
            onPress={onSettings}
            variant="tertiary"
            style={styles.settingsButton}
            disabled={isLoading}
          />
        )}
      </View>

      {isError && (
        <View style={[styles.message, styles.errorMessage]}>
          <Ionicons name="alert-circle" size={16} color={colors.red} />
          <View style={{ flex: 1 }}>
            <View style={styles.messageLine} />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  downloadButton: {
    flex: 1,
  },
  settingsButton: {
    paddingHorizontal: spacing.md,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  successMessage: {
    backgroundColor: `${colors.green}15`,
  },
  errorMessage: {
    backgroundColor: `${colors.red}15`,
  },
  messageLine: {
    height: 1,
    backgroundColor: `${colors.green}30`,
  },
});
