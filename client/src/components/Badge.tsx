import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius, typography, useAppPalette } from '../theme';

type BadgeType = 'done' | 'progress' | 'error';

interface BadgeProps {
  label: string;
  type: BadgeType;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ label, type, style }) => {
  const palette = useAppPalette();
  const badgeStyles = getBadgeStyles(type, palette.isDark);

  return (
    <View style={[styles.container, badgeStyles.container, style]}>
      <Text style={[styles.text, badgeStyles.text]}>{label}</Text>
    </View>
  );
};

function getBadgeStyles(type: BadgeType, isDark: boolean) {
  const baseContainerStyle: ViewStyle = {
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  };

  const baseTextStyle: TextStyle = {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.black as any,
    letterSpacing: 0.4,
  };

  switch (type) {
    case 'done':
      return {
        container: {
          ...baseContainerStyle,
          backgroundColor: isDark ? 'rgba(46,139,87,0.20)' : colors.statusDoneBg,
        },
        text: {
          ...baseTextStyle,
          color: isDark ? '#7CE0A5' : colors.statusDone,
        },
      };
    case 'progress':
      return {
        container: {
          ...baseContainerStyle,
          backgroundColor: isDark ? 'rgba(229,57,53,0.20)' : colors.statusProgressBg,
        },
        text: {
          ...baseTextStyle,
          color: isDark ? '#FF8A85' : colors.statusProgress,
        },
      };
    case 'error':
      return {
        container: {
          ...baseContainerStyle,
          backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFF7E6',
        },
        text: {
          ...baseTextStyle,
          color: isDark ? '#FBBF5D' : '#B45309',
        },
      };
    default:
      return {
        container: baseContainerStyle,
        text: baseTextStyle,
      };
  }
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
  text: {},
});
