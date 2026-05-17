/**
 * SwipeableRow - Row component with swipe-to-action gesture support
 */

import React, { useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, ViewProps } from 'react-native';
import { spacing, typography, useAppPalette } from '@/theme';

interface SwipeableRowProps extends ViewProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  rightAction?: {
    label: string;
    backgroundColor: string;
    icon: React.ReactNode;
  };
  leftAction?: {
    label: string;
    backgroundColor: string;
    icon: React.ReactNode;
  };
  maxSwipe?: number;
}

export const SwipeableRow: React.FC<SwipeableRowProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  rightAction,
  leftAction,
  maxSwipe = 88,
  style,
  ...props
}) => {
  const palette = useAppPalette();
  const translateX = useRef(new Animated.Value(0)).current;
  const actionTriggered = useRef(false);

  const resetPosition = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      damping: 18,
      stiffness: 180,
      mass: 0.8,
    }).start();
  };

  const completeAction = (direction: 'left' | 'right') => {
    if (actionTriggered.current) return;
    actionTriggered.current = true;

    Animated.timing(translateX, {
      toValue: direction === 'left' ? -maxSwipe : maxSwipe,
      duration: 120,
      easing: undefined,
      useNativeDriver: true,
    }).start(() => {
      if (direction === 'left') {
        onSwipeLeft?.();
      } else {
        onSwipeRight?.();
      }
      translateX.setValue(0);
      actionTriggered.current = false;
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
      onPanResponderMove: (_, gesture) => {
        const clamped = Math.max(-maxSwipe, Math.min(maxSwipe, gesture.dx));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_, gesture) => {
        const threshold = maxSwipe * 0.5;
        if (gesture.dx < -threshold && rightAction) {
          completeAction('left');
          return;
        }
        if (gesture.dx > threshold && leftAction) {
          completeAction('right');
          return;
        }
        resetPosition();
      },
      onPanResponderTerminate: resetPosition,
    })
  ).current;

  return (
    <View style={[styles.container, { backgroundColor: palette.surfaceAlt }, style]} {...props}>
      {leftAction ? (
        <View style={[styles.actionBackground, { backgroundColor: leftAction.backgroundColor }]}>
          <View style={styles.actionContentLeft}>
            {leftAction.icon}
            <Text style={styles.actionLabel}>{leftAction.label}</Text>
          </View>
        </View>
      ) : null}

      {rightAction ? (
        <View
          style={[
            styles.actionBackground,
            styles.actionBackgroundRight,
            { backgroundColor: rightAction.backgroundColor },
          ]}
        >
          <View style={styles.actionContentRight}>
            {rightAction.icon}
            <Text style={styles.actionLabel}>{rightAction.label}</Text>
          </View>
        </View>
      ) : null}

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.content,
          { backgroundColor: palette.bg, transform: [{ translateX }] },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  content: {
    zIndex: 2,
  },
  actionBackground: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 1,
  },
  actionBackgroundRight: {
    justifyContent: 'flex-end',
  },
  actionContentLeft: {
    minWidth: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  actionContentRight: {
    minWidth: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  actionLabel: {
    color: 'white',
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
});
