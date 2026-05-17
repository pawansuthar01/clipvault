import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  Extrapolate,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';
import { BrandMark } from './BrandMark';
import { ShimmerLoader } from './ShimmerLoader';

interface MetadataFetchSkeletonProps {
  style?: ViewStyle;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SKELETON_WIDTH = Math.min(SCREEN_WIDTH - spacing.lg * 2, 520);
const INNER_WIDTH = SKELETON_WIDTH - spacing.md * 2;

export const MetadataFetchSkeleton: React.FC<MetadataFetchSkeletonProps> = ({ style }) => {
  const palette = useAppPalette();
  const scan = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    scan.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
    pulse.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [pulse, scan]);

  const scanStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scan.value, [0, 0.12, 0.88, 1], [0, 1, 1, 0], Extrapolate.CLAMP),
    transform: [
      {
        translateX: interpolate(scan.value, [0, 1], [-90, SKELETON_WIDTH], Extrapolate.CLAMP),
      },
      { skewX: '-14deg' },
    ],
  }));

  const brandStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(pulse.value, [0, 1], [1, 1.05], Extrapolate.CLAMP),
      },
    ],
  }));

  const railStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(scan.value, [0, 1], [-120, INNER_WIDTH], Extrapolate.CLAMP),
      },
    ],
  }));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.card, borderColor: palette.border },
        style,
      ]}
    >
      <View style={[styles.preview, { backgroundColor: palette.placeholder }]}>
        <Animated.View style={[styles.scanLine, scanStyle]} />
        <View style={styles.previewCenter}>
          <Animated.View style={brandStyle}>
            <BrandMark size={58} />
          </Animated.View>
          <View style={[styles.previewPill, { backgroundColor: palette.isDark ? 'rgba(11,14,19,0.72)' : 'rgba(255,255,255,0.86)' }]}>
            <Ionicons name="sparkles" size={14} color={colors.red} />
            <Text style={[styles.previewText, { color: palette.text }]}>Reading media details</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.stageRow}>
          {['URL', 'Metadata', 'Formats'].map((stage) => (
            <View key={stage} style={[styles.stagePill, { backgroundColor: palette.pill }]}>
              <Ionicons
                name={stage === 'URL' ? 'link' : stage === 'Metadata' ? 'albums' : 'options'}
                size={13}
                color={colors.red}
              />
              <Text style={[styles.stageText, { color: palette.muted }]}>{stage}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.motionRail, { backgroundColor: palette.pill }]}>
          <Animated.View style={[styles.motionRailFill, railStyle]} />
        </View>

        <ShimmerLoader width={INNER_WIDTH} height={21} borderRadius={borderRadius.md} />
        <ShimmerLoader width={Math.round(INNER_WIDTH * 0.68)} height={14} borderRadius={borderRadius.md} />
        <View style={styles.metaRow}>
          <ShimmerLoader width={86} height={13} borderRadius={borderRadius.sm} />
          <ShimmerLoader width={112} height={13} borderRadius={borderRadius.sm} />
        </View>
        <ShimmerLoader width={Math.round(INNER_WIDTH * 0.92)} height={12} borderRadius={borderRadius.sm} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.md,
  },
  preview: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 76,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  previewCenter: {
    alignItems: 'center',
    gap: spacing.md,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  previewText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  stageRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  stageText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
  motionRail: {
    height: 4,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  motionRailFill: {
    width: 120,
    height: '100%',
    borderRadius: borderRadius.full,
    backgroundColor: colors.red,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
