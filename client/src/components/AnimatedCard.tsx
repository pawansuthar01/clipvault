/**
 * AnimatedCard - Card component with entrance animations
 */

import React, { useEffect } from 'react';
import { ViewProps, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { entranceAnimations } from '@/lib/animationsReanimated';
import { borderRadius, shadows, useAppPalette } from '@/theme';

type AnimationConfig = {
  animatedStyle: Record<string, unknown>;
  trigger?: () => void;
};

interface AnimatedCardProps extends ViewProps {
  children: React.ReactNode;
  elevated?: boolean;
  animation?: 'slideUp' | 'fadeIn' | 'zoomIn' | 'slideInRight';
  delay?: number;
  duration?: number;
}

export const AnimatedCard: React.FC<AnimatedCardProps> = ({
  children,
  elevated = true,
  animation = 'slideUp',
  delay = 0,
  duration = 300,
  style,
  ...props
}) => {
  const palette = useAppPalette();
  let animationConfig: AnimationConfig;

  switch (animation) {
    case 'slideUp':
      animationConfig = entranceAnimations.slideUp(duration, delay);
      break;
    case 'fadeIn':
      animationConfig = entranceAnimations.fadeIn(duration);
      break;
    case 'zoomIn':
      animationConfig = entranceAnimations.zoomIn(duration);
      break;
    case 'slideInRight':
      animationConfig = entranceAnimations.slideInRight(duration);
      break;
    default:
      animationConfig = entranceAnimations.slideUp(duration, delay);
  }

  useEffect(() => {
    animationConfig.trigger?.();
  }, []);

  return (
    <Animated.View
      style={[
        animationConfig.animatedStyle,
        styles.card,
        { backgroundColor: palette.card, borderColor: palette.border },
        elevated ? shadows.md : undefined,
        style,
      ]}
      {...props}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
