/**
 * Production-grade animation system using React Native Reanimated 3
 * Complete suite of entrance, transition, and interactive animations
 */

import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  interpolate,
  Extrapolate,
  withRepeat,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Easing Presets - Production-grade animation curves
 */
export const easingPresets = {
  // Swift curves
  easeInOutCubic: Easing.bezier(0.645, 0.045, 0.355, 1.0),
  easeOutCubic: Easing.bezier(0.215, 0.61, 0.355, 1.0),
  easeInCubic: Easing.bezier(0.55, 0.055, 0.675, 0.19),

  // Smooth curves
  easeInOutSine: Easing.bezier(0.445, 0.05, 0.55, 0.95),
  easeOutSine: Easing.bezier(0.39, 0.575, 0.565, 1.0),
  easeInSine: Easing.bezier(0.47, 0.0, 0.745, 0.715),

  // Spring-like
  easeOutElastic: Easing.bezier(0.175, 0.885, 0.32, 1.275),
  easeOutBounce: Easing.bezier(0.34, 1.56, 0.64, 1.0),

  // Quad
  easeInOutQuad: Easing.bezier(0.455, 0.03, 0.515, 0.955),
  easeOutQuad: Easing.bezier(0.25, 0.46, 0.45, 0.94),

  // Linear
  linear: Easing.linear,

  // Custom
  smooth: Easing.bezier(0.4, 0.0, 0.2, 1.0),
};

/**
 * Timing Config - Production animation speeds
 */
export const timingConfig = {
  fast: 150,
  normal: 300,
  slow: 500,
  verySlow: 800,
};

/**
 * Spring Config - Natural physics-based animations
 */
export const springConfig = {
  default: {
    damping: 10,
    mass: 1,
    stiffness: 100,
    overshootClamping: true,
    restSpeedThreshold: 2,
    restDisplacementThreshold: 2,
  },
  snappy: {
    damping: 8,
    mass: 0.8,
    stiffness: 150,
    overshootClamping: false,
  },
  smooth: {
    damping: 15,
    mass: 1.2,
    stiffness: 80,
    overshootClamping: true,
  },
  bouncy: {
    damping: 6,
    mass: 1,
    stiffness: 120,
    overshootClamping: false,
  },
};

/**
 * Entrance Animation Factories
 */
export const entranceAnimations = {
  /**
   * Fade in animation
   */
  fadeIn: (duration = timingConfig.normal) => {
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
    }));

    const trigger = () => {
      opacity.value = withTiming(1, {
        duration,
        easing: easingPresets.easeOutCubic,
      });
    };

    return { animatedStyle, trigger, opacity };
  },

  /**
   * Fade in with scale (zoom effect)
   */
  zoomIn: (duration = timingConfig.normal) => {
    const scale = useSharedValue(0.8);
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    }));

    const trigger = () => {
      opacity.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
      scale.value = withTiming(1, { duration, easing: easingPresets.easeOutElastic });
    };

    return { animatedStyle, trigger, scale, opacity };
  },

  /**
   * Slide up from bottom
   */
  slideUp: (duration = timingConfig.normal, distance = 100) => {
    const translateY = useSharedValue(distance);
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }));

    const trigger = () => {
      opacity.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
      translateY.value = withTiming(0, { duration, easing: easingPresets.easeOutCubic });
    };

    return { animatedStyle, trigger, translateY, opacity };
  },

  /**
   * Slide left from right
   */
  slideInRight: (duration = timingConfig.normal, distance = 100) => {
    const translateX = useSharedValue(distance);
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateX: translateX.value }],
    }));

    const trigger = () => {
      opacity.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
      translateX.value = withTiming(0, { duration, easing: easingPresets.easeOutCubic });
    };

    return { animatedStyle, trigger, translateX, opacity };
  },

  /**
   * Bounce entrance
   */
  bounce: (duration = timingConfig.slow) => {
    const scale = useSharedValue(0);
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    }));

    const trigger = () => {
      opacity.value = withTiming(1, { duration: timingConfig.fast, easing: easingPresets.linear });
      scale.value = withSpring(1, springConfig.bouncy);
    };

    return { animatedStyle, trigger, scale, opacity };
  },

  /**
   * Rotate entrance (for modals)
   */
  rotateIn: (duration = timingConfig.normal) => {
    const rotate = useSharedValue(45);
    const scale = useSharedValue(0);
    const opacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [
        { rotate: `${rotate.value}deg` },
        { scale: scale.value },
      ],
    }));

    const trigger = () => {
      opacity.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
      rotate.value = withTiming(0, { duration, easing: easingPresets.easeOutCubic });
      scale.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
    };

    return { animatedStyle, trigger, rotate, scale, opacity };
  },
};

/**
 * Exit Animation Factories
 */
export const exitAnimations = {
  fadeOut: (duration = timingConfig.normal) => {
    const opacity = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
    }));

    const trigger = () => {
      opacity.value = withTiming(0, {
        duration,
        easing: easingPresets.easeInCubic,
      });
    };

    return { animatedStyle, trigger, opacity };
  },

  slideDown: (duration = timingConfig.normal, distance = 100) => {
    const translateY = useSharedValue(0);
    const opacity = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }));

    const trigger = () => {
      opacity.value = withTiming(0, { duration, easing: easingPresets.easeInCubic });
      translateY.value = withTiming(distance, { duration, easing: easingPresets.easeInCubic });
    };

    return { animatedStyle, trigger, translateY, opacity };
  },
};

/**
 * Interactive Animations
 */
export const interactiveAnimations = {
  /**
   * Pulse (continuous breathing effect)
   */
  pulse: (minScale = 0.95, maxScale = 1.05, duration = 1500) => {
    const scale = useSharedValue(minScale);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const start = () => {
      scale.value = withRepeat(
        withSequence(
          withTiming(maxScale, { duration: duration / 2, easing: easingPresets.easeInOutSine }),
          withTiming(minScale, { duration: duration / 2, easing: easingPresets.easeInOutSine })
        ),
        -1,
        true
      );
    };

    return { animatedStyle, start, scale };
  },

  /**
   * Shake animation (for errors)
   */
  shake: (intensity = 10, duration = 500) => {
    const translateX = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    const trigger = () => {
      translateX.value = withSequence(
        withTiming(intensity, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(-intensity, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(intensity * 0.7, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(-intensity * 0.7, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(intensity * 0.4, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(-intensity * 0.4, { duration: duration / 8, easing: easingPresets.linear }),
        withTiming(0, { duration: duration / 8, easing: easingPresets.linear })
      );
    };

    return { animatedStyle, trigger, translateX };
  },

  /**
   * Bounce animation
   */
  bounce: (distance = 20, duration = 600) => {
    const translateY = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }],
    }));

    const trigger = () => {
      translateY.value = withSequence(
        withTiming(-distance, { duration: duration / 4, easing: easingPresets.easeOutCubic }),
        withTiming(0, { duration: duration / 4, easing: easingPresets.easeInCubic }),
        withTiming(-distance * 0.6, { duration: duration / 8, easing: easingPresets.easeOutCubic }),
        withTiming(0, { duration: duration / 8, easing: easingPresets.easeInCubic })
      );
    };

    return { animatedStyle, trigger, translateY };
  },

  /**
   * Scale pulse (button press effect)
   */
  scalePulse: (scale = 0.95, duration = 100) => {
    const scaleValue = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scaleValue.value }],
    }));

    const onPressIn = () => {
      scaleValue.value = withTiming(scale, { duration, easing: easingPresets.easeOutCubic });
    };

    const onPressOut = () => {
      scaleValue.value = withTiming(1, { duration, easing: easingPresets.easeOutCubic });
    };

    const trigger = () => {
      scaleValue.value = withSequence(
        withTiming(scale, { duration, easing: easingPresets.easeOutCubic }),
        withTiming(1, { duration, easing: easingPresets.easeOutCubic })
      );
    };

    return { animatedStyle, onPressIn, onPressOut, trigger, scaleValue };
  },

  /**
   * Rotate animation
   */
  rotate: (maxDegrees = 360, duration = 2000, continuous = false) => {
    const rotate = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${rotate.value}deg` }],
    }));

    const trigger = () => {
      if (continuous) {
        rotate.value = withRepeat(
          withTiming(maxDegrees, { duration, easing: easingPresets.linear }),
          -1,
          false
        );
      } else {
        rotate.value = withTiming(maxDegrees, { duration, easing: easingPresets.linear });
      }
    };

    const stop = () => {
      rotate.value = withTiming(0, { duration: timingConfig.normal });
    };

    return { animatedStyle, trigger, stop, rotate };
  },

  /**
   * Swing animation (for error states)
   */
  swing: (angle = 10, duration = 1000) => {
    const rotate = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${rotate.value}deg` }],
    }));

    const trigger = () => {
      rotate.value = withRepeat(
        withSequence(
          withTiming(angle, { duration: duration / 4, easing: easingPresets.easeInOutSine }),
          withTiming(-angle, { duration: duration / 2, easing: easingPresets.easeInOutSine }),
          withTiming(0, { duration: duration / 4, easing: easingPresets.easeInOutSine })
        ),
        3,
        false
      );
    };

    return { animatedStyle, trigger, rotate };
  },
};

/**
 * Sequence Animation Helper
 * Combine multiple animations in sequence
 */
export const sequenceAnimation = (
  animationSteps: Array<() => void>,
  delays: number[] = []
) => {
  return async () => {
    for (let i = 0; i < animationSteps.length; i++) {
      if (delays[i]) {
        await new Promise(resolve => setTimeout(resolve, delays[i]));
      }
      animationSteps[i]();
    }
  };
};

/**
 * Parallax scroll helper
 */
export const parallaxValues = (scrollY: SharedValue<number>, distance = 50) => {
  return interpolate(
    scrollY.value,
    [0, distance],
    [0, distance * 0.3],
    Extrapolate.CLAMP
  );
};

/**
 * Interpolation helper for complex animations
 */
export const interpolateRange = (
  value: SharedValue<number>,
  inputRange: number[],
  outputRange: (string | number)[]
) => {
  return interpolate(value.value, inputRange, outputRange as number[], Extrapolate.CLAMP);
};

/**
 * Custom easing presets not in standard library
 */
export const customEasings = {
  easeOutBackCustom: Easing.bezier(0.175, 0.885, 0.32, 1.275),
  easeOutBounceCustom: Easing.bezier(0.39, 0.575, 0.565, 1),
  easeInBack: Easing.bezier(0.6, -0.28, 0.735, 0.045),
};
