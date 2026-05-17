/**
 * ShimmerLoader - Animated shimmer effect for loading states
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ViewProps, Dimensions } from 'react-native';
import Animated, { useSharedValue, withRepeat, withTiming, interpolate, Extrapolate, useAnimatedStyle } from 'react-native-reanimated';
import { borderRadius, useAppPalette } from '@/theme';

interface ShimmerLoaderProps extends ViewProps {
  width?: number;
  height?: number;
  borderRadius?: number;
  duration?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ShimmerLoader: React.FC<ShimmerLoaderProps> = ({
  width = SCREEN_WIDTH - 32,
  height = 16,
  borderRadius: radius = 8,
  duration = 1000,
  style,
  ...props
}) => {
  const shimmerAnimation = useSharedValue(0);
  const palette = useAppPalette();

  useEffect(() => {
    shimmerAnimation.value = withRepeat(
      withTiming(1, { duration }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmerAnimation.value,
      [0, 1],
      [-width, width],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ translateX }],
    };
  });

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: palette.placeholder,
        },
        style,
      ]}
      {...props}
    >
      <Animated.View
        style={[
          {
            width: width * 0.2,
            height: '100%',
            backgroundColor: palette.isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.78)',
            opacity: 0.9,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
