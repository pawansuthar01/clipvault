import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, spacing, typography, useAppPalette } from '../theme';
import { AnimatedProgressBar } from './AnimatedProgressBar';

interface DownloadProgressCardProps {
  title: string;
  meta: string;
  progress: number;
  speed?: number;
  eta?: number;
  style?: ViewStyle;
}

export const DownloadProgressCard: React.FC<DownloadProgressCardProps> = ({
  title,
  meta,
  progress,
  speed = 0,
  eta = 0,
  style,
}) => {
  const palette = useAppPalette();

  const formatSpeed = (bytesPerSecond: number): string => {
    const sizes = ['B/s', 'KB/s', 'MB/s'];
    let s = bytesPerSecond;
    let sizeIndex = 0;
    while (s >= 1024 && sizeIndex < sizes.length - 1) {
      s /= 1024;
      sizeIndex++;
    }
    return `${s.toFixed(1)} ${sizes[sizeIndex]}`;
  };

  const formatETA = (milliseconds: number): string => {
    const seconds = Math.ceil(milliseconds / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes < 60) return `${minutes}m ${remainingSeconds}s`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <View style={[styles.container, style]}>
      {title.length > 0 && <Text style={[styles.title, { color: palette.text }]}>{title}</Text>}
      <View style={styles.metaRow}>
        {meta.length > 0 && <Text style={[styles.meta, { color: palette.muted }]}>{meta}</Text>}
        {speed > 0 && <Text style={[styles.meta, { color: palette.muted }]}>{formatSpeed(speed)}</Text>}
        {eta > 0 && <Text style={[styles.meta, { color: palette.muted }]}>{formatETA(eta)}</Text>}
      </View>
      <AnimatedProgressBar
        progress={Math.max(0, Math.min(100, progress))}
        height={5}
        backgroundColor={palette.pill}
        progressColor={colors.red}
        animated
        duration={300}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.sm,
  },
  title: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  meta: {
    fontSize: typography.size.xs,
  },
});
