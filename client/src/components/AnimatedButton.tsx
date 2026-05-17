/**
 * AnimatedButton - Button with scale and haptic feedback animation
 */

import React, { useState } from 'react';
import { GestureResponderEvent, ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { interactiveAnimations } from '@/lib/animationsReanimated';
import { Button, type ButtonProps } from './Button';

interface AnimatedButtonProps extends Omit<ButtonProps, 'onPress'> {
  onPress?: (event: GestureResponderEvent) => void;
  hapticFeedback?: boolean;
  scale?: number;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  onPress,
  hapticFeedback = true,
  scale = 0.95,
  ...props
}) => {
  const { animatedStyle, trigger } = interactiveAnimations.scalePulse(scale);

  const handlePress = (event: GestureResponderEvent) => {
    // Trigger animation
    trigger();

    // Haptic feedback (if available)
    if (hapticFeedback) {
      try {
        // In a real app, you'd import Haptics from expo
        // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        // Silently fail if haptics not available
      }
    }

    onPress?.(event);
  };

  return (
    <Animated.View style={animatedStyle}>
      <Button {...props} onPress={handlePress} />
    </Animated.View>
  );
};
