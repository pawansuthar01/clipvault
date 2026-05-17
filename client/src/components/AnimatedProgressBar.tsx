/**
 * AnimatedProgressBar - Animated progress bar with smooth transitions
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import Animated, { useSharedValue, withTiming, interpolate, Extrapolate, useAnimatedStyle } from 'react-native-reanimated';
import { colors, borderRadius } from '@/theme';

interface AnimatedProgressBarProps extends ViewProps {
  progress: number; // 0-100
  height?: number;
  backgroundColor?: string;
  progressColor?: string;
  showLabel?: boolean;
  animated?: boolean;
  duration?: number;
}

export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  progress,
  height = 6,
  backgroundColor = colors.bgSecondary,
  progressColor = colors.accent,
  showLabel = false,
  animated = true,
  duration = 300,
  style,
  ...props
}) => {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      animatedProgress.value = withTiming(progress, { duration });
    } else {
      animatedProgress.value = progress;
    }
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const width = interpolate(
      animatedProgress.value,
      [0, 100],
      [0, 100],
      Extrapolate.CLAMP
    );

    return {
      width: `${width}%`,
    };
  });

  return (
    <View
      style={[
        styles.container,
        {
          height,
          backgroundColor,
          borderRadius: borderRadius.full,
        },
        style,
      ]}
      {...props}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            backgroundColor: progressColor,
            borderRadius: borderRadius.full,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
