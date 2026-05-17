import { Animated, Easing } from 'react-native';

export const animations = {
  /**
   * Fade in animation
   */
  fadeIn(duration: number = 300): Animated.CompositeAnimation {
    const opacity = new Animated.Value(0);
    return {
      start: (callback?: (result: { finished: boolean }) => void) => {
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }).start(callback);
      },
      stop: () => {},
      reset: () => opacity.setValue(0),
    } as unknown as Animated.CompositeAnimation;
  },

  /**
   * Slide in from bottom
   */
  slideInUp(duration: number = 400): Animated.Value {
    return new Animated.Value(300);
  },

  /**
   * Pulse animation
   */
  pulse(duration: number = 1000): Animated.Value {
    const scale = new Animated.Value(1);
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.1,
          duration: duration / 2,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: duration / 2,
          useNativeDriver: true,
        }),
      ])
    ).start();
    return scale;
  },

  /**
   * Shake animation
   */
  shake(duration: number = 400): Animated.Value {
    const translateX = new Animated.Value(0);
    Animated.sequence([
      Animated.timing(translateX, { toValue: -10, duration: duration / 4, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: 10, duration: duration / 4, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: -5, duration: duration / 4, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: 0, duration: duration / 4, useNativeDriver: true }),
    ]).start();
    return translateX;
  },

  /**
   * Bounce animation
   */
  bounce(duration: number = 600): Animated.Value {
    const translateY = new Animated.Value(0);
    Animated.sequence([
      Animated.timing(translateY, { toValue: -20, duration: duration / 2, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: duration / 2, useNativeDriver: true }),
    ]).start();
    return translateY;
  },
};

export const easings = {
  easeInSine: Easing.in(Easing.sin),
  easeOutSine: Easing.out(Easing.sin),
  easeInOutSine: Easing.inOut(Easing.sin),
  easeInCubic: Easing.in(Easing.cubic),
  easeOutCubic: Easing.out(Easing.cubic),
  easeInOutCubic: Easing.inOut(Easing.cubic),
};
