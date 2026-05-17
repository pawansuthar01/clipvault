import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { APP_BRAND_NAME, APP_BRAND_TAGLINE } from '@/config/branding';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';
import { BrandMark } from './BrandMark';

interface AppLaunchLoaderProps {
  message?: string;
  style?: ViewStyle;
}

const mediaTiles = [
  { icon: 'videocam', label: 'Video' },
  { icon: 'musical-notes', label: 'Audio' },
  { icon: 'phone-portrait', label: 'Local' },
] as const;

export const AppLaunchLoader: React.FC<AppLaunchLoaderProps> = ({
  message = 'Opening ClipVault',
  style,
}) => {
  const palette = useAppPalette();
  const intro = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(intro, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const liftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(lift, {
          toValue: 1,
          duration: 1150,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lift, {
          toValue: 0,
          duration: 1150,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );

    const sweepLoop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 1600,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      })
    );

    liftLoop.start();
    sweepLoop.start();

    return () => {
      liftLoop.stop();
      sweepLoop.stop();
    };
  }, [intro, lift, sweep]);

  const heroStyle = {
    opacity: intro,
    transform: [
      {
        translateY: intro.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
      {
        scale: intro.interpolate({
          inputRange: [0, 1],
          outputRange: [0.94, 1],
        }),
      },
    ],
  };

  const markStyle = {
    transform: [
      {
        translateY: lift.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -8],
        }),
      },
      {
        scale: lift.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.04],
        }),
      },
    ],
  };

  const sweepStyle = {
    transform: [
      {
        translateX: sweep.interpolate({
          inputRange: [0, 1],
          outputRange: [-120, 220],
        }),
      },
    ],
  };

  const tileStyle = (index: number) => ({
    opacity: lift.interpolate({
      inputRange: [0, 0.35 + index * 0.08, 1],
      outputRange: [0.78, 1, 0.78],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: lift.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, index === 1 ? -8 : -4, 0],
        }),
      },
    ],
  });

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }, style]}>
      <Animated.View style={[styles.hero, heroStyle]}>
        <View style={styles.stage}>
          <View style={[styles.backPlate, { backgroundColor: palette.surface, borderColor: palette.border }]} />
          <Animated.View style={[styles.markWrap, markStyle]}>
            <BrandMark size={94} style={shadows.lg as any} />
          </Animated.View>
          <View style={styles.tileRow}>
            {mediaTiles.map((tile, index) => (
              <Animated.View
                key={tile.label}
                style={[
                  styles.tile,
                  { backgroundColor: palette.card, borderColor: palette.border },
                  tileStyle(index),
                ]}
              >
                <Ionicons
                  name={tile.icon}
                  size={17}
                  color={index === 1 ? colors.accent2 : colors.red}
                />
                <Text style={[styles.tileText, { color: palette.muted }]}>{tile.label}</Text>
              </Animated.View>
            ))}
          </View>
        </View>

        <Text style={[styles.brand, { color: palette.text }]}>{APP_BRAND_NAME}</Text>
        <Text style={[styles.tagline, { color: palette.muted }]}>{APP_BRAND_TAGLINE}</Text>

        <View style={[styles.loaderTrack, { backgroundColor: palette.pill }]}>
          <Animated.View style={[styles.loaderSweep, sweepStyle]} />
        </View>
        <Text style={[styles.message, { color: palette.subtle }]}>{message}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  hero: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  stage: {
    width: 250,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  backPlate: {
    position: 'absolute',
    width: 190,
    height: 116,
    borderRadius: borderRadius.massive,
    borderWidth: 1,
    transform: [{ rotate: '-7deg' }],
    ...shadows.sm,
  },
  markWrap: {
    zIndex: 2,
  },
  tileRow: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    minWidth: 68,
    minHeight: 54,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    ...shadows.xs,
  },
  tileText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
  brand: {
    fontSize: typography.size.massive,
    lineHeight: typography.size.massive * typography.lineHeight.tight,
    fontWeight: typography.weight.black as any,
    textAlign: 'center',
  },
  tagline: {
    marginTop: spacing.sm,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold as any,
    textAlign: 'center',
  },
  loaderTrack: {
    width: 220,
    height: 6,
    borderRadius: borderRadius.full,
    marginTop: spacing.huge,
    overflow: 'hidden',
  },
  loaderSweep: {
    width: 110,
    height: '100%',
    borderRadius: borderRadius.full,
    backgroundColor: colors.red,
  },
  message: {
    marginTop: spacing.md,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
    textAlign: 'center',
  },
});
